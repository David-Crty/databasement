<?php

namespace App\Queries;

use App\Enums\BackupJobStatus;
use App\Enums\SnapshotFileStatus;
use App\Models\BackupJob;
use App\Models\Snapshot;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

/**
 * The figures of the dashboard cards, for the current organization.
 */
class DashboardQuery
{
    /**
     * Completed snapshots, how many of them were verified on a volume, and how
     * many lost every copy.
     *
     * @return array{total: int, verified: int, missing: int}
     */
    public static function snapshotCounts(): array
    {
        $completed = Snapshot::query()->completed();

        return [
            'total' => $completed->count(),
            'verified' => (clone $completed)
                ->whereHas('files', fn (Builder $query) => $query->whereNotNull('file_verified_at'))
                ->count(),
            'missing' => (clone $completed)->fileMissing()->count(),
        ];
    }

    public static function storedBytes(): int
    {
        return (int) Snapshot::query()->completed()->sum('file_size');
    }

    /**
     * The share of finished jobs of the last 30 days that completed, as a
     * percentage with one decimal (0 without any), and the jobs running now.
     *
     * @return array{rate: float, running: int}
     */
    public static function successRate(): array
    {
        $counts = BackupJob::forCurrentOrg()
            ->toBase()
            ->where('created_at', '>=', Carbon::now()->subDays(30))
            ->whereIn('status', [BackupJobStatus::Completed, BackupJobStatus::Failed])
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $completed = (int) ($counts[BackupJobStatus::Completed->value] ?? 0);
        $finished = $completed + (int) ($counts[BackupJobStatus::Failed->value] ?? 0);

        return [
            'rate' => $finished > 0 ? round(($completed / $finished) * 100, 1) : 0.0,
            'running' => BackupJob::forCurrentOrg()->where('status', BackupJobStatus::Running)->count(),
        ];
    }

    /**
     * Jobs per day and status over the last `$days` days of the display
     * timezone, oldest day first.
     *
     * @return list<array{date: Carbon, counts: array<string, int>}>
     */
    public static function jobsPerDay(int $days): array
    {
        $timezone = config('app.display_timezone');
        $start = Carbon::now($timezone)->subDays($days - 1)->startOfDay();

        $jobs = BackupJob::forCurrentOrg()
            ->where('created_at', '>=', $start)
            ->get(['id', 'status', 'created_at'])
            ->groupBy(fn (BackupJob $job): string => $job->created_at?->copy()->setTimezone($timezone)->format('Y-m-d') ?? '');

        $perDay = [];

        for ($i = 0; $i < $days; $i++) {
            $date = $start->copy()->addDays($i);
            /** @var Collection<int, BackupJob> $dayJobs */
            $dayJobs = $jobs->get($date->format('Y-m-d'), new Collection);

            $perDay[] = [
                'date' => $date,
                'counts' => collect(BackupJobStatus::cases())
                    ->mapWithKeys(fn (BackupJobStatus $status) => [$status->value => $dayJobs->where('status', $status)->count()])
                    ->all(),
            ];
        }

        return $perDay;
    }

    /**
     * The size of the completed copies on each volume, largest first.
     *
     * @return list<array{name: string, bytes: int}>
     */
    public static function storageByVolume(): array
    {
        return array_values(Snapshot::query()
            ->join('snapshot_files', 'snapshot_files.snapshot_id', '=', 'snapshots.id')
            ->where('snapshot_files.status', SnapshotFileStatus::Completed)
            ->join('volumes', 'snapshot_files.volume_id', '=', 'volumes.id')
            ->selectRaw('volumes.name, SUM(snapshots.file_size) as total_size')
            ->groupBy('volumes.id', 'volumes.name')
            ->orderByDesc('total_size')
            ->toBase()
            ->get()
            ->map(fn (object $volume): array => ['name' => (string) $volume->name, 'bytes' => (int) $volume->total_size])
            ->all());
    }

    /**
     * The jobs of the last 30 days, newest first, as the status grid shows
     * them (capped, since every job is one square).
     *
     * @return Collection<int, BackupJob>
     */
    public static function recentJobs(): Collection
    {
        return BackupJob::forCurrentOrg()
            ->select(['id', 'status', 'duration_ms', 'created_at'])
            ->with([
                'snapshot:id,backup_job_id,database_name,database_server_id' => [
                    'databaseServer:id,name',
                ],
                'restore:id,backup_job_id,target_server_id,snapshot_id' => [
                    'targetServer:id,name',
                    'snapshot:id,database_name,database_server_id' => [
                        'databaseServer:id,name',
                    ],
                ],
            ])
            ->where('created_at', '>=', now()->subDays(30))
            ->latest('created_at')
            ->limit(1000)
            ->get();
    }

    /**
     * The latest jobs, running ones first, optionally of one status or one
     * server (as backup source or restore target).
     *
     * @return Collection<int, BackupJob>
     */
    public static function latestJobs(?BackupJobStatus $status = null, ?string $serverId = null, int $limit = 12): Collection
    {
        $query = BackupJob::forCurrentOrg()
            ->withoutLogs()
            ->with([
                'snapshot.databaseServer',
                'restore.targetServer',
                'restore.snapshot.databaseServer',
            ])
            ->orderByRaw("CASE WHEN status = 'running' THEN 0 ELSE 1 END")
            ->orderBy('created_at', 'desc')
            ->limit($limit);

        if ($status !== null) {
            $query->where('status', $status);
        }

        if ($serverId !== null) {
            BackupJobQuery::applyServerFilter($query, $serverId);
        }

        return $query->get();
    }
}
