<?php

namespace App\Http\Resources\Web\BackupJob;

use App\Enums\BackupJobStatus;
use App\Http\Resources\Web\WebResource;
use App\Models\BackupJob;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;

/**
 * A job as a row of a listing shows it: its status cell, duration and the
 * logs and cancel buttons.
 *
 * @mixin BackupJob
 */
class JobStatusResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'runningFor' => $this->status === BackupJobStatus::Running ? $this->started_at?->diffForHumans(null, CarbonInterface::DIFF_ABSOLUTE) : null,
            'duration' => $this->getHumanDuration(),
            'can' => [
                'cancel' => $request->user()->can('cancel', $this->resource),
            ],
        ];
    }
}
