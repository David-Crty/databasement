<?php

namespace App\Queries;

use App\Models\BackupSchedule;
use App\Models\Scopes\DatabaseServerOrganizationScope;
use Illuminate\Database\Eloquent\Builder;

class BackupScheduleQuery
{
    /**
     * The schedules with what uses them: the enabled servers backing up on
     * each (counted and named), every backup on it, and the scheduled
     * restores running on it (counted and named in the organization, counted
     * in every organization). Schedules are shared, so any backup or
     * scheduled restore of any organization blocks deletion.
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
                'scheduledRestores as total_scheduled_restores_count' => fn ($query) => $query->withoutGlobalScope(DatabaseServerOrganizationScope::class),
            ])
            ->with([
                'backups' => fn ($query) => $query->whereRelation('databaseServer', 'backups_enabled', true),
                'backups.databaseServer:id,name',
                'scheduledRestores:id,name,backup_schedule_id',
            ])
            ->orderBy('name');
    }
}
