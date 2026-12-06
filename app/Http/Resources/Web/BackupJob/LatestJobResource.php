<?php

namespace App\Http\Resources\Web\BackupJob;

use App\Http\Resources\Web\WebResource;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use Illuminate\Http\Request;

/**
 * A line of the "Latest Jobs" card: what ran, on which server and database,
 * with its status.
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
        $restore = $snapshot ? null : $this->relatedOrNull('restore', Restore::class);
        $restored = $restore?->getRelationValue('snapshot');
        $source = $snapshot ?? ($restored instanceof Snapshot ? $restored : null);
        $server = $snapshot ? $snapshot->databaseServer : $restore?->getRelationValue('targetServer');

        return [
            'id' => $this->id,
            'kind' => $snapshot ? 'backup' : ($restore ? 'restore' : null),
            'status' => $this->status->value,
            'databaseType' => $source?->database_type->value,
            'server' => $server instanceof DatabaseServer ? ['id' => $server->id, 'name' => $server->name] : null,
            'databaseName' => $snapshot ? $snapshot->database_name : $restore?->schema_name,
            'createdAgo' => $this->created_at?->diffForHumans(short: true),
        ];
    }
}
