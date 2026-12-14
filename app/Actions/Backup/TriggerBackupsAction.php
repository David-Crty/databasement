<?php

namespace App\Actions\Backup;

use App\Models\Backup;
use App\Services\Backup\DTO\TriggerBackupsResult;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

class TriggerBackupsAction
{
    use AsFake, AsObject;

    /**
     * Trigger several backup configurations, each on its own: one that cannot
     * start is reported and does not stop the others.
     *
     * @param  iterable<Backup>  $backups
     * @param  array<string, list<string>>  $databaseNames  Per backup id, the only databases to back up
     */
    public function handle(iterable $backups, ?int $triggeredByUserId = null, array $databaseNames = []): TriggerBackupsResult
    {
        $outcomes = [];

        foreach ($backups as $backup) {
            try {
                $discovery = TriggerBackupAction::run($backup, $triggeredByUserId, databaseNames: $databaseNames[$backup->id] ?? null)->discovery;
                $outcomes[] = ['backup' => $backup, 'discovery' => $discovery, 'error' => null];
            } catch (\Throwable $e) {
                $outcomes[] = ['backup' => $backup, 'discovery' => null, 'error' => $e->getMessage()];
            }
        }

        return new TriggerBackupsResult($outcomes);
    }
}
