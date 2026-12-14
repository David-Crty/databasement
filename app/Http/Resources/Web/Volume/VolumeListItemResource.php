<?php

namespace App\Http\Resources\Web\Volume;

use App\Http\Resources\Web\WebResource;
use App\Models\Volume;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * @mixin Volume
 */
class VolumeListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $used = $this->usedStorageBytes();
        $limit = $this->maxStorageBytes();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->type,
            'typeLabel' => $this->getVolumeType()->label(),
            'configSummary' => collect($this->getConfigSummary())
                ->map(fn (string $value, string $label) => ['label' => $label, 'value' => $value])
                ->values(),
            'usage' => [
                'used' => Formatters::humanFileSize($used),
                'limitGb' => Formatters::bytesToGb($limit),
                'full' => $limit !== null && $used >= $limit,
            ],
            'createdAt' => Formatters::humanDate($this->created_at),
            'createdAgo' => $this->created_at?->diffForHumans(),
            // Snapshots whose only copy is on this volume, deleted with it.
            'exclusiveSnapshotsCount' => (int) $this->resource->getAttribute('exclusive_snapshots_count'),
            'hasSnapshotFiles' => (int) $this->resource->getAttribute('snapshot_files_count') > 0,
            'can' => [
                'update' => $request->user()->can('viewForm', $this->resource),
                'delete' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
