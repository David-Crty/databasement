<?php

namespace App\Http\Resources\Web\Configuration;

use App\Http\Resources\Web\WebResource;
use App\Models\BackupSchedule;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A schedule of the backup configuration screen with what uses it, as
 * BackupScheduleQuery::withUsage() loads it.
 *
 * @mixin BackupSchedule
 */
class BackupScheduleResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $servers = (int) $this->resource->getAttribute('backups_count');
        $allBackups = (int) $this->resource->getAttribute('total_backups_count');
        $restores = (int) $this->resource->getAttribute('scheduled_restores_count');
        $allRestores = (int) $this->resource->getAttribute('total_scheduled_restores_count');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'expression' => $this->expression,
            'description' => Formatters::cronTranslation($this->expression),
            'servers' => ['count' => $servers, 'names' => Formatters::truncatedList($this->backups->pluck('databaseServer.name'))],
            'scheduledRestores' => ['count' => $restores, 'names' => Formatters::truncatedList($this->scheduledRestores->pluck('name'))],
            'deleteBlockedReason' => match (true) {
                $allBackups > 0 && $allRestores > 0 => __('In use by servers and scheduled restores'),
                $allBackups > 0 => __('In use by servers'),
                $allRestores > 0 => __('In use by scheduled restores'),
                default => null,
            },
            'can' => [
                'update' => $request->user()->can('update', $this->resource),
                'delete' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
