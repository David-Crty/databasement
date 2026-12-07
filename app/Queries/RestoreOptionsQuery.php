<?php

namespace App\Queries;

use App\Enums\DatabaseType;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Models\SnapshotFile;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * What the restore and scheduled restore forms offer: source servers,
 * compatible targets and the stored copies a restore can read.
 */
class RestoreOptionsQuery
{
    /**
     * Servers with a completed snapshot, optionally of one database type.
     * Redis is restored by hand, so it is never a source.
     *
     * @return Collection<int, DatabaseServer>
     */
    public static function sourceServers(?string $databaseType = null): Collection
    {
        return DatabaseServer::query()
            ->whereHas('snapshots', function (Builder $query) {
                /** @var Builder<Snapshot> $query */
                $query->completed();
            })
            ->when($databaseType, fn (Builder $query) => $query->whereRaw('database_type = ?', [$databaseType]))
            ->where('database_type', '!=', DatabaseType::REDIS->value)
            ->orderBy('name')
            ->get(['id', 'name', 'database_type']);
    }

    /**
     * Servers a snapshot of this type can be restored onto. Redis is restored
     * by hand, so it is never a target.
     *
     * @return Collection<int, DatabaseServer>
     */
    public static function targetServers(DatabaseType $databaseType): Collection
    {
        return DatabaseServer::query()
            ->whereRaw('database_type = ?', [$databaseType->value])
            ->where('database_type', '!=', DatabaseType::REDIS->value)
            ->orderBy('name')
            ->get(['id', 'name', 'database_type', 'host', 'port']);
    }

    /**
     * The copies of a snapshot a restore onto $target can read: one per
     * volume the file still exists on, and only remote ones for a target
     * behind an agent.
     *
     * @return Collection<int, SnapshotFile>
     */
    public static function sourceCopies(Snapshot $snapshot, ?DatabaseServer $target): Collection
    {
        return SnapshotFile::query()
            ->where('snapshot_id', $snapshot->id)
            ->completed()
            ->fileExists()
            ->when($target?->agent_id !== null, fn (Builder $query) => $query->reachableByAgent())
            ->with('volume')
            ->oldest('id')
            ->get();
    }

    /**
     * The database names a scheduled restore can take from each source
     * server: those with a completed snapshot still on a volume.
     *
     * @param  array<int, string>  $serverIds
     * @return array<string, array<int, string>>
     */
    public static function restorableDatabaseNames(array $serverIds): array
    {
        return Snapshot::query()
            ->whereIn('database_server_id', $serverIds)
            ->completed()
            ->fileExists()
            ->distinct()
            ->orderBy('database_name')
            ->get(['database_server_id', 'database_name'])
            ->groupBy('database_server_id')
            ->map(fn (Collection $snapshots) => $snapshots->map(fn (Snapshot $snapshot) => $snapshot->database_name)->unique()->values()->all())
            ->all();
    }

    /**
     * A target as its select option: the host (and port) tell apart servers
     * of the same name.
     */
    public static function serverLabel(DatabaseServer $server): string
    {
        $location = trim((string) $server->host);

        if ($location !== '' && $server->port) {
            $location .= ':'.$server->port;
        }

        return $location !== '' ? "{$server->name}  ·  {$location}" : $server->name;
    }
}
