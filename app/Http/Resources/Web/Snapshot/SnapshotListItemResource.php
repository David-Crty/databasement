<?php

namespace App\Http\Resources\Web\Snapshot;

use App\Enums\Ability;
use App\Enums\DatabaseType;
use App\Enums\SnapshotFileStatus;
use App\Http\Resources\Web\BackupJob\JobStatusResource;
use App\Http\Resources\Web\WebResource;
use App\Models\Snapshot;
use App\Models\SnapshotFile;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A row of the snapshot list. What a row offers (restore, download, delete,
 * lock, comment) is decided here from its state and the policies.
 *
 * @mixin Snapshot
 */
class SnapshotListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $status = $this->deleting ? 'deleting' : $this->job->status->value;
        $finished = in_array($status, ['completed', 'failed', 'cancelled'], true);
        $downloadable = $this->files->filter(fn (SnapshotFile $file) => $file->status === SnapshotFileStatus::Completed);
        $lastVerifiedAt = $this->lastVerifiedAt();

        return [
            'id' => $this->id,
            'databaseName' => $this->database_name,
            'databaseType' => $this->database_type->value,
            'server' => ['id' => $this->databaseServer->id, 'name' => $this->databaseServer->name],
            'status' => $status,
            'job' => new JobStatusResource($this->job),
            'size' => $this->file_size ? $this->getHumanFileSize() : null,
            'createdAt' => Formatters::humanDate($this->created_at),
            'createdAgo' => $this->created_at?->diffForHumans(),
            'comment' => $this->comment,
            'locked' => $this->locked,
            'deleting' => $this->deleting,
            'missingFile' => $this->hasMissingFile() ? [
                'lastVerifiedAt' => Formatters::humanDate($lastVerifiedAt),
                'lastVerifiedAgo' => $lastVerifiedAt?->diffForHumans(),
            ] : null,
            'volumes' => SnapshotVolumeResource::list($this->files),
            'downloads' => $downloadable
                ->map(fn (SnapshotFile $file) => [
                    'fileId' => $file->id,
                    'volumeName' => $file->volume->name,
                    'volumeType' => $file->volume->type,
                    'exists' => $file->file_exists,
                ])
                ->values(),
            'can' => [
                'restore' => $status === 'completed'
                    && $this->hasExistingFile()
                    && $this->database_type !== DatabaseType::REDIS
                    && $user->can('restoreFrom', $this->resource),
                'download' => $status === 'completed'
                    && $downloadable->contains(fn (SnapshotFile $file) => $file->file_exists)
                    && $user->can('download', $this->resource),
                'delete' => $finished && $user->can('delete', $this->resource),
                // A locked snapshot shows a disabled delete button to whoever could delete it otherwise.
                'deleteIfUnlocked' => $finished && $this->locked && $user->can(Ability::DeleteSnapshots->value),
                'lock' => $user->can('lock', $this->resource),
                'comment' => $user->can('update', $this->resource),
            ],
        ];
    }
}
