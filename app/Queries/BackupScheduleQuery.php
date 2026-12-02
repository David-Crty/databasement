<?php

namespace App\Queries;

use App\Models\BackupSchedule;
use Illuminate\Database\Eloquent\Builder;

class BackupScheduleQuery
{
    /**
     * The schedules with what uses them: the enabled servers backing up on
     * each (counted and named), every backup on it (which blocks deletion)
     * and the scheduled restores running on it.
     *
     * @return Builder<BackupSchedule>
     */
    public static function withUsage(): Builder
    {
        return BackupSchedule::query()
            ->withCount([
                'backups as backups_count' => fn ($query) => $query->whereRelation('databaseServer', 'backups_enabled', true),
                'backups as total_backups_count',
                'scheduledRestores as scheduled_restores_count',
            ])
            ->with([
                'backups' => fn ($query) => $query->whereRelation('databaseServer', 'backups_enabled', true),
                'backups.databaseServer:id,name',
                'scheduledRestores:id,name,backup_schedule_id',
            ])
            ->orderBy('name');
    }
}
