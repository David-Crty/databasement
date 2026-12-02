<?php

namespace App\Http\Resources\Web\BackupJob;

use App\Http\Resources\Web\WebResource;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use Illuminate\Http\Request;

/**
 * A line of a "Latest Jobs" card: a backup (its snapshot's server and
 * database) or a restore (its target server and schema).
 *
 * @mixin BackupJob
 */
class LatestJobResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $snapshot = $this->relatedOrNull('snapshot', Snapshot::class);
        $restore = $snapshot === null ? $this->relatedOrNull('restore', Restore::class) : null;
        $server = $snapshot->databaseServer ?? $restore?->targetServer;
        $databaseType = $snapshot !== null ? $snapshot->database_type : $restore?->snapshot?->database_type;

        return [
            'id' => $this->id,
            'kind' => $snapshot !== null ? 'backup' : ($restore !== null ? 'restore' : null),
            'server' => $server instanceof DatabaseServer ? ['id' => $server->id, 'name' => $server->name] : null,
            'databaseType' => $databaseType?->value,
            'databaseName' => $snapshot !== null ? $snapshot->database_name : $restore?->schema_name,
            'status' => $this->status->value,
            'createdAgo' => $this->created_at?->diffForHumans(short: true),
        ];
    }
}
