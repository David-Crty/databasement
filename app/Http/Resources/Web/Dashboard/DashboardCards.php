<?php

namespace App\Http\Resources\Web\Dashboard;

use App\Enums\BackupJobStatus;
use App\Queries\DashboardQuery;
use App\Support\Formatters;

/**
 * The props of the dashboard cards, one method per card. Each runs its
 * queries, so the controller hands them to Inertia as deferred closures.
 */
class DashboardCards
{
    /**
     * The statuses the activity chart stacks, bottom to top.
     */
    private const ACTIVITY_STATUSES = [
        BackupJobStatus::Completed,
        BackupJobStatus::Failed,
        BackupJobStatus::Running,
        BackupJobStatus::Pending,
    ];

    /**
     * @return array{total: int, totalLabel: string, verified: int, missing: int}
     */
    public static function snapshots(): array
    {
        $counts = DashboardQuery::snapshotCounts();

        return [...$counts, 'totalLabel' => number_format($counts['total'])];
    }

    /**
     * @return array{total: string}
     */
    public static function storage(): array
    {
        return ['total' => Formatters::humanFileSize(DashboardQuery::storedBytes())];
    }

    /**
     * @return array{rate: float, tone: 'success'|'warning'|'error', running: int}
     */
    public static function successRate(): array
    {
        ['rate' => $rate, 'running' => $running] = DashboardQuery::successRate();

        return [
            'rate' => $rate,
            'tone' => match (true) {
                $rate >= 90 => 'success',
                $rate >= 70 => 'warning',
                default => 'error',
            },
            'running' => $running,
        ];
    }

    /**
     * @return array{labels: list<string>, series: list<array{status: string, counts: list<int>}>}
     */
    public static function jobsActivity(): array
    {
        $days = DashboardQuery::jobsPerDay(14);

        return [
            'labels' => array_map(fn (array $day): string => $day['date']->format('M j'), $days),
            'series' => array_map(fn (BackupJobStatus $status): array => [
                'status' => $status->value,
                'counts' => array_map(fn (array $day): int => $day['counts'][$status->value], $days),
            ], self::ACTIVITY_STATUSES),
        ];
    }

    /**
     * The volumes holding snapshots, labelled with their size; none while
     * nothing is stored.
     *
     * @return list<array{label: string, bytes: int, size: string}>
     */
    public static function storageDistribution(): array
    {
        $volumes = DashboardQuery::storageByVolume();

        if (array_sum(array_column($volumes, 'bytes')) === 0) {
            return [];
        }

        return array_map(function (array $volume): array {
            $size = Formatters::humanFileSize($volume['bytes']);

            return ['label' => "{$volume['name']} ({$size})", 'bytes' => $volume['bytes'], 'size' => $size];
        }, $volumes);
    }
}
