<?php

namespace App\Actions\Restore;

use App\Models\BackupJob;
use App\Models\Restore;
use App\Services\Backup\RestoreTask;
use App\Services\NotificationService;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

class CompleteRestoreAction
{
    use AsFake, AsObject;

    public function __construct(
        private NotificationService $notificationService,
    ) {}

    public function handle(Restore $restore): void
    {
        DB::transaction(function () use ($restore) {
            $restore->update(['checksum_verified' => $this->checksumVerified($restore->job)]);

            $restore->job->markCompleted();
        });

        DB::afterCommit(fn () => $this->notificationService->notifyRestoreSuccess($restore));
    }

    /**
     * Read the logs fresh: the listing's job is loaded without them, and an
     * agent's logs are merged just before completion.
     */
    private function checksumVerified(BackupJob $job): bool
    {
        return collect($job->fresh()->logs ?? [])->contains(
            fn (array $entry) => ($entry['message'] ?? null) === RestoreTask::CHECKSUM_VERIFIED_MESSAGE
                && ($entry['level'] ?? null) === 'success'
        );
    }
}
