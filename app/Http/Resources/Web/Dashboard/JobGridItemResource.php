<?php

namespace App\Http\Resources\Web\Dashboard;

use App\Http\Resources\Web\WebResource;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A square of the job status grid and the details its tooltip shows.
 *
 * @mixin BackupJob
 */
class JobGridItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $snapshot = $this->relatedOrNull('snapshot', Snapshot::class);
        $restore = $this->relatedOrNull('restore', Restore::class);
        $restored = $restore?->getRelationValue('snapshot');
        $server = $snapshot?->getRelationValue('databaseServer') ?? $restore?->getRelationValue('targetServer');

        return [
            'id' => $this->id,
            'kind' => $snapshot ? 'backup' : 'restore',
            'status' => $this->status->value,
            'server' => $server instanceof DatabaseServer ? $server->name : __('Unknown'),
            'database' => $snapshot->database_name ?? ($restored instanceof Snapshot ? $restored->database_name : ''),
            'duration' => $this->getHumanDuration(),
            'createdAgo' => $this->created_at?->diffForHumans(short: true),
            'createdAt' => Formatters::humanDate($this->created_at),
        ];
    }
}
