<?php

namespace App\Http\Resources\Web\ScheduledRestore;

use App\Http\Resources\Web\WebResource;
use App\Models\BackupSchedule;
use App\Models\DatabaseServer;
use App\Models\ScheduledRestore;
use Illuminate\Http\Request;

/**
 * A row of the scheduled restore list, with the values the edit form starts
 * from.
 *
 * @mixin ScheduledRestore
 */
class ScheduledRestoreListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $source = $this->relatedOrNull('sourceServer', DatabaseServer::class);
        $target = $this->relatedOrNull('targetServer', DatabaseServer::class);
        $schedule = $this->relatedOrNull('backupSchedule', BackupSchedule::class);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'enabled' => $this->enabled,
            'source' => [
                'databaseName' => $this->source_database_name ?? __('(any database)'),
                'databaseType' => $source?->database_type->value,
                'server' => $source ? ['id' => $source->id, 'name' => $source->name] : null,
            ],
            'target' => [
                'schemaName' => $this->schema_name,
                'databaseType' => $target?->database_type->value,
                'server' => $target ? ['id' => $target->id, 'name' => $target->name] : null,
            ],
            'schedule' => $schedule ? [
                'name' => $schedule->name,
                'expression' => $schedule->expression,
                'translation' => $schedule->cronTranslation(),
            ] : null,
            'lastRun' => $this->last_executed_at ? [
                'status' => $this->last_skip_reason ? 'skipped' : ($this->lastRestore?->job?->status->value ?? 'pending'),
                'ago' => $this->last_executed_at->diffForHumans(),
                'skipReason' => $this->last_skip_reason ? ScheduledRestore::skipReasonLabel($this->last_skip_reason) : null,
                'restoreId' => $this->last_skip_reason ? null : $this->lastRestore?->id,
            ] : null,
            'form' => [
                'name' => $this->name,
                'source_server_id' => $this->source_server_id,
                'source_database_name' => (string) $this->source_database_name,
                'target_server_id' => $this->target_server_id,
                'schema_name' => $this->schema_name,
                'backup_schedule_id' => (string) $this->backup_schedule_id,
                'enabled' => $this->enabled,
                'options' => [
                    'force_database' => (bool) $this->getOption('force_database', false),
                    'owner_user' => (string) $this->getOption('owner_user', ''),
                    'parallel_restore' => (bool) $this->getOption('parallel_restore', false),
                ],
            ],
            'can' => [
                'run' => $user->can('run', $this->resource),
                'update' => $user->can('update', $this->resource),
                'delete' => $user->can('delete', $this->resource),
            ],
        ];
    }
}
