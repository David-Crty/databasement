<?php

namespace App\Queries;

use App\Models\Snapshot;
use App\Queries\Concerns\OrdersByJobStatus;
use App\Support\Formatters;
use Illuminate\Database\Eloquent\Builder;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\AllowedSort;
use Spatie\QueryBuilder\QueryBuilder;

class SnapshotQuery
{
    use OrdersByJobStatus;

    private const ALLOWED_SORT_COLUMNS = [
        'started_at',
        'created_at',
        'file_size',
        'database_name',
        'status',
        'duration_ms',
    ];

    /**
     * `job` is loaded without its `logs` blob: the listing only needs the status.
     * The logs modal re-fetches the job in full.
     *
     * @return array<int|string, mixed>
     */
    private static function relationships(): array
    {
        return [
            'databaseServer',
            'backup',
            'files.volume',
            'triggeredBy',
            'job' => fn ($query) => $query->withoutLogs(),
        ];
    }

    /**
     * @return QueryBuilder<Snapshot>
     */
    public static function make(): QueryBuilder
    {
        return QueryBuilder::for(Snapshot::class)
            ->with(self::relationships())
            ->allowedFilters(
                AllowedFilter::exact('database_server_id'),
                AllowedFilter::partial('database_name'),
                AllowedFilter::exact('database_type'),
                AllowedFilter::exact('method'),
                AllowedFilter::callback('status', function (Builder $query, $value) {
                    $query->whereHas('job', fn (Builder $q) => $q->whereRaw('status = ?', [$value]));
                }),
                AllowedFilter::callback('search', self::applySearch(...)),
            )
            ->allowedSorts(
                AllowedSort::field('started_at'),
                AllowedSort::field('created_at'),
                AllowedSort::field('file_size'),
                AllowedSort::field('database_name'),
            )
            ->defaultSort('-started_at');
    }

    /**
     * Build query from manual parameters (for the web index pages).
     *
     * @return Builder<Snapshot>
     */
    public static function buildFromParams(
        ?string $search = null,
        string $statusFilter = 'all',
        ?string $serverFilter = null,
        ?string $dbTypeFilter = null,
        ?string $flagFilter = null,
        string $sortColumn = 'started_at',
        string $sortDirection = 'desc'
    ): Builder {
        $query = Snapshot::query()
            ->with(self::relationships());

        $query
            ->when($search !== null && $search !== '', function (Builder $query) use ($search) {
                self::applySearch($query, $search);
            })
            ->when($statusFilter !== 'all' && $statusFilter !== '', function (Builder $query) use ($statusFilter) {
                $query->whereHas('job', fn (Builder $q) => $q->whereRaw('status = ?', [$statusFilter]));
            })
            ->when($serverFilter, function (Builder $query) use ($serverFilter) {
                $query->whereRaw('database_server_id = ?', [$serverFilter]);
            })
            ->when($dbTypeFilter, function (Builder $query) use ($dbTypeFilter) {
                $query->whereRaw('database_type = ?', [$dbTypeFilter]);
            })
            ->when($flagFilter === 'missing', function (Builder $query) {
                $query->fileMissing();
            })
            ->when($flagFilter === 'locked', function (Builder $query) {
                $query->where('locked', true);
            });

        $direction = Formatters::sortDirection($sortDirection);
        $sortColumn = Formatters::sortColumn($sortColumn, self::ALLOWED_SORT_COLUMNS, 'started_at');

        if ($sortColumn === 'status') {
            return self::orderByJobStatus($query, 'snapshots.backup_job_id', $direction);
        }

        if ($sortColumn === 'duration_ms') {
            return self::orderByJobDuration($query, 'snapshots.backup_job_id', $direction);
        }

        return $query->orderBy($sortColumn, $direction);
    }

    /**
     * @param  Builder<Snapshot>  $query
     */
    private static function applySearch(Builder $query, string $search): void
    {
        $query->where(function (Builder $q) use ($search) {
            $q->whereHas('databaseServer', function (Builder $sq) use ($search) {
                $sq->whereRaw('name LIKE ?', ["%{$search}%"])
                    ->orWhereRaw('host LIKE ?', ["%{$search}%"]);
            })
                ->orWhere('database_name', 'like', "%{$search}%")
                ->orWhere('comment', 'like', "%{$search}%")
                ->orWhereRaw('id LIKE ?', ["%{$search}%"]);
        });
    }
}
