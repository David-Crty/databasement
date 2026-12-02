<?php

namespace App\Http\Resources\Web\Snapshot;

use App\Enums\SnapshotFileStatus;
use App\Http\Resources\Web\WebResource;
use App\Models\SnapshotFile;
use Illuminate\Http\Request;

/**
 * One stored copy of a snapshot, as the volume badge shows it: the state
 * decides its colour and the tooltip says why.
 *
 * @mixin SnapshotFile
 */
class SnapshotVolumeResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        [$state, $tooltip] = match (true) {
            $this->status === SnapshotFileStatus::Failed => ['failed', $this->error ?: __('Upload to this volume failed')],
            $this->status === SnapshotFileStatus::Pending => ['pending', __('Upload pending')],
            $this->error !== null => ['failed', $this->error],
            ! $this->file_exists => ['missing', __('Backup file not found on volume')],
            default => ['stored', $this->volume->getVolumeType()->label()],
        };

        return [
            'name' => $this->volume->name,
            'type' => $this->volume->type,
            'state' => $state,
            'tooltip' => $tooltip,
        ];
    }
}
