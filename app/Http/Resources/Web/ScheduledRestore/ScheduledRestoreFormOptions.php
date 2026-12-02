<?php

namespace App\Http\Resources\Web\ScheduledRestore;

use App\Enums\DatabaseType;
use App\Models\BackupSchedule;
use App\Models\DatabaseServer;
use App\Queries\RestoreOptionsQuery;

/**
 * What the scheduled restore form offers: the schedules, the source servers
 * with the databases they hold snapshots of, and the targets each source can
 * be restored onto.
 */
class ScheduledRestoreFormOptions
{
    /**
     * @return array{schedules: array<int, array{value: string, label: string}>, sources: array<int, array{value: string, label: string, databases: array<int, string>, targetIds: array<int, string>}>, targets: array<int, array{value: string, label: string}>}
     */
    public static function make(): array
    {
        $sources = RestoreOptionsQuery::sourceServers()
            ->reject(fn (DatabaseServer $server) => $server->database_type === DatabaseType::REDIS)
            ->values();
        $databases = RestoreOptionsQuery::restorableDatabaseNames($sources->map(fn (DatabaseServer $server) => $server->id)->values()->all());
        $targetsByType = $sources
            ->map(fn (DatabaseServer $server) => $server->database_type)
            ->unique()
            ->mapWithKeys(fn (DatabaseType $type) => [$type->value => RestoreOptionsQuery::targetServers($type)]);

        return [
            'schedules' => BackupSchedule::query()
                ->orderBy('name')
                ->get(['id', 'name', 'expression'])
                ->map(fn (BackupSchedule $schedule) => ['value' => $schedule->id, 'label' => $schedule->displayLabel()])
                ->values()
                ->all(),
            'sources' => $sources
                ->map(fn (DatabaseServer $server) => [
                    'value' => $server->id,
                    'label' => $server->name,
                    'databases' => $databases[$server->id] ?? [],
                    'targetIds' => $targetsByType[$server->database_type->value]->map(fn (DatabaseServer $target) => $target->id)->values()->all(),
                ])
                ->values()
                ->all(),
            'targets' => $targetsByType
                ->flatten(1)
                ->map(fn (DatabaseServer $server) => ['value' => $server->id, 'label' => RestoreOptionsQuery::serverLabel($server)])
                ->values()
                ->all(),
        ];
    }
}
