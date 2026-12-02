<?php

namespace App\Http;

use App\Enums\BackupDiscoveryState;
use App\Services\Backup\DTO\TriggerBackupsResult;

/**
 * The toast that sums up a "Backup now": one line per backup configuration
 * in the description, the title telling how many started, wait for their
 * agent or failed.
 */
class BackupRunToast
{
    public static function flash(TriggerBackupsResult $result, bool $single = false): void
    {
        if ($result->isEmpty()) {
            Toast::warning(__('No backup configurations to start'));

            return;
        }

        if ($single) {
            self::flashSingle($result->outcomes[0]);

            return;
        }

        $description = implode("\n", array_map(
            fn (array $outcome): string => match ($outcome['discovery']) {
                BackupDiscoveryState::NotNeeded => '✓ '.$outcome['backup']->getDisplayLabel(),
                BackupDiscoveryState::Dispatched, BackupDiscoveryState::AlreadyRunning => '⏳ '.$outcome['backup']->getDisplayLabel(),
                null => '✗ '.$outcome['backup']->getDisplayLabel().': '.$outcome['error'],
            },
            $result->outcomes,
        ));

        $failures = $result->failedCount();

        if ($failures === 0) {
            match (true) {
                $result->has(BackupDiscoveryState::Dispatched) => Toast::success(__('Database discovery dispatched to agent. Backups will start once databases are discovered.'), $description),
                $result->has(BackupDiscoveryState::AlreadyRunning) => Toast::info(__('Database discovery is already running on the agent. Backups will start once databases are discovered.'), $description),
                default => Toast::success(__('All backups started successfully!'), $description),
            };

            return;
        }

        if ($failures === count($result->outcomes)) {
            Toast::error(__('All backups failed!'), $description);

            return;
        }

        Toast::warning(
            $result->waitingCount() === 0
                ? __(':count backups started, :failures failed', [
                    'count' => $result->startedCount(),
                    'failures' => $failures,
                ])
                : __(':count backups started, :waiting waiting for database discovery, :failures failed', [
                    'count' => $result->startedCount(),
                    'waiting' => $result->waitingCount(),
                    'failures' => $failures,
                ]),
            $description,
        );
    }

    /**
     * @param  array{backup: \App\Models\Backup, discovery: BackupDiscoveryState|null, error: string|null}  $outcome
     */
    private static function flashSingle(array $outcome): void
    {
        $label = $outcome['backup']->getDisplayLabel();

        match ($outcome['discovery']) {
            BackupDiscoveryState::Dispatched => Toast::success(__('Database discovery dispatched to agent. Backups will start once databases are discovered.'), $label),
            BackupDiscoveryState::AlreadyRunning => Toast::info(__('Database discovery is already running on the agent. Backups will start once databases are discovered.'), $label),
            BackupDiscoveryState::NotNeeded => Toast::success(__('Backup started successfully!'), $label),
            null => Toast::error((string) $outcome['error']),
        };
    }
}
