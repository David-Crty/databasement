<?php

namespace App\Http\Resources\Web\BackupJob;

use App\Console\Commands\RecoverStuckJobsCommand;
use App\Enums\BackupJobStatus;
use App\Http\Resources\Web\WebResource;
use App\Models\BackupJob;
use App\Models\Organization;
use App\Models\Snapshot;
use App\Models\SnapshotFile;
use App\Services\Backup\OutputBuffer;
use App\Services\CurrentOrganization;
use App\Support\Formatters;
use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * A job with its logs, as the logs modal shows it. The relations are loaded
 * without the organization scopes (see ShowBackupJobRequest), so a member
 * following a notification into another organization still sees the
 * servers involved.
 *
 * @mixin BackupJob
 */
class JobLogsResource extends WebResource
{
    /**
     * Every rendered output line is a DOM node: the same head-and-tail cut
     * ShellProcessor applies when capturing, on a tighter budget.
     */
    private const int OUTPUT_BUDGET_BYTES = 4096;

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $restore = $this->restore;
        $snapshot = $this->snapshot ?? $restore?->snapshot;
        $isBackup = $this->snapshot !== null;

        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'kind' => $isBackup ? 'backup' : 'restore',
            'snapshotId' => $snapshot?->id,
            'databaseType' => $snapshot?->database_type->value,
            'title' => $isBackup
                ? "{$this->snapshot->databaseServer->name} / {$this->snapshot->database_name}"
                : ($restore ? "{$restore->targetServer->name} / {$restore->schema_name}" : null),
            'restoreTarget' => $restore ? "{$restore->targetServer->name} / {$restore->schema_name}" : null,
            'otherOrganization' => $this->otherOrganization($snapshot),
            'heartbeat' => $this->heartbeat(),
            'missingFile' => $snapshot !== null && $snapshot->hasMissingFile() ? $this->lastVerified($snapshot) : null,
            'compression' => $snapshot?->compression_type ? [
                'value' => $snapshot->compression_type->value,
                'label' => $snapshot->compression_type->label(),
            ] : null,
            'volumes' => $snapshot === null ? [] : $snapshot->files
                ->map(fn (SnapshotFile $file) => [
                    'type' => $file->volume->type,
                    'label' => $file->volume->getVolumeType()->label(),
                ])
                ->values()
                ->all(),
            'agentName' => $this->snapshot?->getAgentName(),
            'metadata' => $snapshot?->metadata ? json_encode($snapshot->metadata, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) : null,
            'startedAt' => Formatters::humanDate($this->started_at),
            'duration' => $this->completed_at ? $this->getHumanDuration() : null,
            'triggeredBy' => ($this->snapshot->triggeredBy ?? $restore?->triggeredBy)?->name,
            'logs' => array_map(fn (array $log) => $this->logLine($log), $this->getLogs()),
            'can' => [
                'cancel' => $request->user()->can('cancel', $this->resource),
            ],
        ];
    }

    /**
     * The organization the job belongs to when it is not the current one.
     */
    private function otherOrganization(?Snapshot $snapshot): ?string
    {
        $organizationId = $snapshot?->databaseServer->organization_id ?? $this->restore?->targetServer->organization_id;

        if ($organizationId === null || $organizationId === app(CurrentOrganization::class)->id()) {
            return null;
        }

        return Organization::find($organizationId)?->name;
    }

    /**
     * How long ago the running command last reported, counted on by the browser.
     *
     * @return array{ageSeconds: int, warningSeconds: int, retryMinutes: int|null}|null
     */
    private function heartbeat(): ?array
    {
        if ($this->status !== BackupJobStatus::Running || $this->command_heartbeat_at === null) {
            return null;
        }

        return [
            'ageSeconds' => (int) max(0, $this->command_heartbeat_at->diffInSeconds(now())),
            'warningSeconds' => BackupJob::COMMAND_HEARTBEAT_WARNING_SECONDS,
            'retryMinutes' => $this->snapshot?->databaseServer?->agent_id
                ? intdiv(RecoverStuckJobsCommand::COMMAND_HEARTBEAT_STALE_SECONDS, 60)
                : null,
        ];
    }

    /**
     * @return array{lastVerifiedAt: string|null, lastVerifiedAgo: string|null}
     */
    private function lastVerified(Snapshot $snapshot): array
    {
        $lastVerifiedAt = $snapshot->lastVerifiedAt();

        return [
            'lastVerifiedAt' => Formatters::humanDate($lastVerifiedAt),
            'lastVerifiedAgo' => $lastVerifiedAt?->diffForHumans(),
        ];
    }

    /**
     * @param  array<string, mixed>  $log
     * @return array<string, mixed>
     */
    private function logLine(array $log): array
    {
        $timestamp = Carbon::parse($log['timestamp'])->setTimezone(config('app.display_timezone'));
        $isCommand = $log['type'] === 'command';
        $exitCode = isset($log['exit_code']) ? (int) $log['exit_code'] : null;
        $running = $isCommand && ($log['status'] ?? null) === 'running';

        $state = match (true) {
            $running => 'warning',
            $isCommand && $exitCode !== null => $exitCode === 0 ? 'success' : 'error',
            $isCommand => 'info',
            default => (string) ($log['level'] ?? 'info'),
        };

        return [
            'time' => $timestamp->format('H:i:s'),
            'date' => $timestamp->format('M d'),
            'level' => $isCommand ? 'command' : (string) ($log['level'] ?? 'info'),
            'state' => $state,
            'running' => $running,
            'command' => $isCommand ? (string) $log['command'] : null,
            'message' => $isCommand ? null : (string) ($log['message'] ?? ''),
            'output' => $isCommand ? $this->outputLines((string) ($log['output'] ?? '')) : [],
            'exitCode' => $exitCode,
            'duration' => isset($log['duration_ms']) ? Formatters::humanDuration((int) $log['duration_ms']) : null,
            'context' => ! empty($log['context']) ? json_encode($log['context'], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) : null,
        ];
    }

    /**
     * @return list<array{text: string, truncated: bool}>
     */
    private function outputLines(string $output): array
    {
        $buffer = new OutputBuffer(self::OUTPUT_BUDGET_BYTES, self::OUTPUT_BUDGET_BYTES);
        $buffer->append(trim($output));
        $rendered = $buffer->toString();
        $marker = $buffer->marker();

        if ($rendered === '') {
            return [];
        }

        return array_map(
            fn (string $line) => ['text' => $line, 'truncated' => $line === $marker],
            explode("\n", $rendered),
        );
    }
}
