<?php

namespace App\Exceptions\Backup;

use App\Services\Backup\DTO\BackupResult;

/**
 * Thrown when uploading the backup archive failed for at least one target
 * volume. Carries the full per-volume outcome so callers can persist the
 * successful copies before failing the job.
 */
class VolumeTransferException extends BackupException
{
    public function __construct(public readonly BackupResult $result, string $message)
    {
        parent::__construct($message);
    }
}
