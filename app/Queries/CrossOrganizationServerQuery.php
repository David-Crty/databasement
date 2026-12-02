<?php

namespace App\Queries;

use App\Enums\BackupJobStatus;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Scopes\DatabaseServerOrganizationScope;
use App\Models\Scopes\OrganizationScope;
use App\Models\Snapshot;
use Illuminate\Database\Eloquent\Builder;

class CrossOrganizationServerQuery
{
    /**
     * Every database server of every organization with its latest backup,
     * searchable by server name, host or organization name.
     *
     * @return Builder<DatabaseServer>
     */
    public static function build(string $search = ''): Builder
    {
        $latestSnapshot = Snapshot::query()
            ->withoutGlobalScope(DatabaseServerOrganizationScope::class)
            ->whereColumn('snapshots.database_server_id', 'database_servers.id')
            ->orderByDesc('snapshots.created_at')
            ->limit(1);

        return DatabaseServer::query()
            ->withoutGlobalScope(OrganizationScope::class)
            ->with('organization')
            ->addSelect([
                'latest_backup_at' => (clone $latestSnapshot)->select('snapshots.created_at'),
                'latest_backup_status' => (clone $latestSnapshot)
                    ->join('backup_jobs', 'backup_jobs.id', '=', 'snapshots.backup_job_id')
                    ->select('backup_jobs.status'),
            ])
            ->withCasts([
                'latest_backup_at' => 'datetime',
                'latest_backup_status' => BackupJobStatus::class,
            ])
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search) {
                $query->where('database_servers.name', 'like', "%{$search}%")
                    ->orWhere('database_servers.host', 'like', "%{$search}%")
                    ->orWhereRelation('organization', 'name', 'like', "%{$search}%");
            }))
            ->orderBy(Organization::select('name')->whereColumn('organizations.id', 'database_servers.organization_id'))
            ->orderBy('database_servers.name');
    }
}
