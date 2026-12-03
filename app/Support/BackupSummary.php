<?php

namespace App\Support;

use App\Enums\DatabaseSelectionMode;
use App\Enums\DatabaseType;
use App\Models\Backup;

/**
 * One-line descriptions of a backup configuration (what it backs up, how
 * long it keeps it), as the server page lists them.
 */
class BackupSummary
{
    /**
     * Short description of what will be backed up for the summary callout.
     *
     * @param  array<string, mixed>  $entry
     */
    public static function selectionSummary(array $entry, DatabaseType $serverType): ?string
    {
        if ($serverType === DatabaseType::REDIS) {
            return null;
        }

        if ($serverType->identifiesDatabasesByPath()) {
            $paths = $entry['database_names'] ?? [];
            $count = is_array($paths) ? count(array_filter($paths)) : 0;

            if ($count === 0) {
                return null;
            }

            return trans_choice(
                '{1} :count file|[2,*] :count files',
                $count,
                ['count' => $count],
            );
        }

        $mode = $entry['database_selection_mode'] ?? DatabaseSelectionMode::All->value;

        if ($mode === DatabaseSelectionMode::All->value) {
            return __('All databases');
        }

        if ($mode === DatabaseSelectionMode::Selected->value) {
            /** @var array<int, string> $names */
            $names = $entry['database_names'] ?? [];
            $count = count($names);

            // Fallback: the user is typing comma-separated names, count them.
            if ($count === 0 && ! empty($entry['database_names_input'])) {
                $count = count(array_filter(
                    array_map('trim', explode(',', (string) $entry['database_names_input']))
                ));
            }

            if ($count === 0) {
                return null;
            }

            return trans_choice(
                '{1} :count database|[2,*] :count databases',
                $count,
                ['count' => $count],
            );
        }

        if ($mode === DatabaseSelectionMode::Pattern->value) {
            $pattern = $entry['database_include_pattern'] ?? '';

            if ($pattern === '') {
                return null;
            }

            return __('databases matching /:pattern/i', ['pattern' => $pattern]);
        }

        return null;
    }

    /**
     * Human-readable retention summary for the summary callout.
     *
     * @param  array<string, mixed>  $entry
     */
    public static function retentionSummary(array $entry): string
    {
        $policy = $entry['retention_policy'] ?? Backup::RETENTION_DAYS;

        if ($policy === Backup::RETENTION_FOREVER) {
            return __('indefinitely');
        }

        if ($policy === Backup::RETENTION_DAYS) {
            $days = (int) ($entry['retention_days'] ?? 14);

            return trans_choice(
                '{1} the last :count day|[2,*] the last :count days',
                $days,
                ['count' => $days],
            );
        }

        $parts = [];

        if (! empty($entry['gfs_keep_daily'])) {
            $parts[] = trans_choice(
                '{1} :count daily|[2,*] :count daily',
                (int) $entry['gfs_keep_daily'],
                ['count' => (int) $entry['gfs_keep_daily']],
            );
        }

        if (! empty($entry['gfs_keep_weekly'])) {
            $parts[] = trans_choice(
                '{1} :count weekly|[2,*] :count weekly',
                (int) $entry['gfs_keep_weekly'],
                ['count' => (int) $entry['gfs_keep_weekly']],
            );
        }

        if (! empty($entry['gfs_keep_monthly'])) {
            $parts[] = trans_choice(
                '{1} :count monthly|[2,*] :count monthly',
                (int) $entry['gfs_keep_monthly'],
                ['count' => (int) $entry['gfs_keep_monthly']],
            );
        }

        if ($parts === []) {
            return __('GFS (not configured)');
        }

        return __('GFS (:tiers)', ['tiers' => implode(', ', $parts)]);
    }
}
