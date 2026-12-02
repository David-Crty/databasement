<?php

namespace App\Services\Backup\DTO;

use App\Enums\BackupDiscoveryState;
use App\Models\Backup;

readonly class TriggerBackupsResult
{
    /**
     * @param  list<array{backup: Backup, discovery: BackupDiscoveryState|null, error: string|null}>  $outcomes  Per backup configuration: the discovery state once triggered, or why it failed
     */
    public function __construct(
        public array $outcomes,
    ) {}

    public function isEmpty(): bool
    {
        return $this->outcomes === [];
    }

    /**
     * Backups started right away.
     */
    public function startedCount(): int
    {
        return count(array_filter($this->outcomes, fn (array $outcome): bool => $outcome['discovery'] === BackupDiscoveryState::NotNeeded));
    }

    public function failedCount(): int
    {
        return count(array_filter($this->outcomes, fn (array $outcome): bool => $outcome['error'] !== null));
    }

    /**
     * Backups waiting for their agent to list the databases.
     */
    public function waitingCount(): int
    {
        return count($this->outcomes) - $this->startedCount() - $this->failedCount();
    }

    public function has(BackupDiscoveryState $state): bool
    {
        foreach ($this->outcomes as $outcome) {
            if ($outcome['discovery'] === $state) {
                return true;
            }
        }

        return false;
    }
}
