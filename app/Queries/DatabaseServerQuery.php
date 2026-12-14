<?php

namespace App\Queries;

use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Services\Backup\Databases\DatabaseProvider;
use App\Support\Formatters;
use Illuminate\Database\Eloquent\Builder;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\AllowedSort;
use Spatie\QueryBuilder\QueryBuilder;

class DatabaseServerQuery
{
    private const ALLOWED_SORT_COLUMNS = [
        'name',
        'host',
        'database_type',
        'created_at',
    ];

    /**
     * @return QueryBuilder<DatabaseServer>
     */
    public static function make(): QueryBuilder
    {
        return QueryBuilder::for(DatabaseServer::class)
            ->with(['backups.volumes', 'backups.backupSchedule', 'sshConfig', 'notificationChannels'])
            ->allowedFilters(
                AllowedFilter::partial('name'),
                AllowedFilter::partial('host'),
                AllowedFilter::exact('database_type'),
                AllowedFilter::partial('description'),
                AllowedFilter::exact('managed_by'),
            )
            ->allowedSorts(
                AllowedSort::field('name'),
                AllowedSort::field('host'),
                AllowedSort::field('database_type'),
                AllowedSort::field('created_at'),
            )
            ->defaultSort('-created_at');
    }

    /**
     * The database servers index: search, type filter and sort.
     *
     * @return Builder<DatabaseServer>
     */
    public static function buildFromParams(
        ?string $search = null,
        ?string $dbTypeFilter = null,
        string $sortColumn = 'created_at',
        string $sortDirection = 'desc'
    ): Builder {
        $sortColumn = Formatters::sortColumn($sortColumn, self::ALLOWED_SORT_COLUMNS);

        return DatabaseServer::query()
            ->with(['backups.volumes', 'backups.backupSchedule', 'sshConfig', 'agent', 'notificationChannels'])
            ->withCount([
                'snapshots' => function (Builder $q) {
                    /** @var Builder<Snapshot> $q */
                    return $q->completed();
                },
                'snapshots as all_snapshots_count',
            ])
            ->addSelect([
                'restores_count' => Restore::selectRaw('count(*)')
                    ->whereColumn('target_server_id', 'database_servers.id'),
            ])
            ->when($search !== null && $search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('host', 'like', "%{$search}%")
                        ->orWhere('database_type', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($dbTypeFilter, function (Builder $query) use ($dbTypeFilter) {
                $query->whereRaw('database_type = ?', [$dbTypeFilter]);
            })
            ->orderBy($sortColumn, Formatters::sortDirection($sortDirection));
    }

    /**
     * Whether the server answers: its agent's heartbeat for an agent-backed
     * server (the app cannot reach it), a connection test otherwise.
     *
     * @return array{success: bool, message: string}
     */
    public static function connectionStatus(DatabaseServer $server): array
    {
        if ($server->agent_id) {
            $online = $server->agent?->isOnline() ?? false;

            return ['success' => $online, 'message' => $online ? __('Agent online') : __('Agent offline')];
        }

        $result = app(DatabaseProvider::class)->testConnectionForServer($server);

        return ['success' => (bool) $result['success'], 'message' => (string) $result['message']];
    }
}
