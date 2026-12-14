<?php

namespace App\Http\Resources\Web\Restore;

use App\Http\Resources\Web\BackupJob\JobStatusResource;
use App\Http\Resources\Web\WebResource;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A row of the restore history. A row whose snapshot and target still exist
 * carries what the wizard needs to run it again.
 *
 * @mixin Restore
 */
class RestoreListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $snapshot = $this->relatedOrNull('snapshot', Snapshot::class);
        $target = $this->relatedOrNull('targetServer', DatabaseServer::class);

        return [
            'id' => $this->id,
            'databaseType' => $snapshot?->database_type->value,
            'source' => $snapshot ? [
                'snapshotId' => $snapshot->id,
                'databaseName' => $snapshot->database_name,
                'server' => ['id' => $snapshot->databaseServer->id, 'name' => $snapshot->databaseServer->name],
            ] : null,
            'target' => [
                'schemaName' => $this->schema_name,
                'server' => $target ? ['id' => $target->id, 'name' => $target->name] : null,
            ],
            'status' => $this->job->status->value,
            'job' => new JobStatusResource($this->job),
            'restoreTarget' => $target ? "{$target->name} / {$this->schema_name}" : null,
            'createdAt' => Formatters::humanDate($this->created_at),
            'createdAgo' => $this->created_at?->diffForHumans(),
            'scheduledRestore' => $this->scheduledRestore?->name,
            'triggeredBy' => $this->triggeredBy->name ?? __('system'),
            'rerun' => $snapshot && $target && $user->can('create', Restore::class) ? [
                'snapshotId' => $snapshot->id,
                'targetServerId' => $target->id,
                'schemaName' => $this->schema_name,
                'snapshotFileId' => $this->snapshot_file_id,
                'options' => [
                    'forceDatabase' => (bool) $this->getOption('force_database', false),
                    'ownerUser' => (string) $this->getOption('owner_user', ''),
                    'parallelRestore' => (bool) $this->getOption('parallel_restore', false),
                ],
            ] : null,
            'can' => [
                'delete' => $user->can('delete', $this->resource),
            ],
        ];
    }
}
