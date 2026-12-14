<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\DatabaseSelectionMode;
use App\Http\Resources\Web\WebResource;
use App\Models\Backup;
use Illuminate\Http\Request;

/**
 * One backup configuration as a card of the server form holds it.
 *
 * @mixin Backup
 */
class BackupConfigurationFormResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'volume_ids' => $this->volumes->pluck('id')->all(),
            'path' => $this->path ?? '',
            'backup_schedule_id' => $this->backup_schedule_id ?? '',
            'retention_policy' => $this->retention_policy ?? Backup::RETENTION_DAYS,
            'retention_days' => $this->retention_days ?? 14,
            'gfs_keep_daily' => $this->gfs_keep_daily ?? 7,
            'gfs_keep_weekly' => $this->gfs_keep_weekly ?? 4,
            'gfs_keep_monthly' => $this->gfs_keep_monthly ?? 12,
            'database_selection_mode' => ($this->database_selection_mode ?? DatabaseSelectionMode::All)->value,
            'database_names' => $this->database_names ?? [],
            'database_names_input' => implode(', ', $this->database_names ?? []),
            'database_include_pattern' => $this->database_include_pattern ?? '',
            'exclude_tables' => ! empty($this->excluded_tables),
            'excluded_tables' => implode(', ', $this->excluded_tables ?? []),
        ];
    }

    /**
     * A new card: the default schedule, days-based retention, every database.
     *
     * @return array<string, mixed>
     */
    public static function defaults(?string $scheduleId): array
    {
        return [
            'id' => null,
            'volume_ids' => [],
            'path' => '',
            'backup_schedule_id' => $scheduleId ?? '',
            'retention_policy' => Backup::RETENTION_DAYS,
            'retention_days' => 14,
            'gfs_keep_daily' => 7,
            'gfs_keep_weekly' => 4,
            'gfs_keep_monthly' => 12,
            'database_selection_mode' => DatabaseSelectionMode::All->value,
            'database_names' => [],
            'database_names_input' => '',
            'database_include_pattern' => '',
            'exclude_tables' => false,
            'excluded_tables' => '',
        ];
    }
}
