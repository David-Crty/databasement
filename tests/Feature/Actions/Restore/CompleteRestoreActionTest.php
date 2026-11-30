<?php

use App\Actions\Restore\CompleteRestoreAction;
use App\Enums\BackupJobStatus;
use App\Exceptions\Backup\JobCancelledException;
use App\Models\NotificationChannel;
use App\Models\Restore;
use App\Notifications\RestoreSuccessNotification;
use Illuminate\Support\Facades\Notification;

test('it completes the job and notifies the success', function () {
    NotificationChannel::factory()->email()->create();
    $restore = Restore::factory()->withStatus('running')->create();
    $restore->targetServer->update(['notification_trigger' => 'all']);

    CompleteRestoreAction::run($restore);

    expect($restore->job->fresh()->status)->toBe(BackupJobStatus::Completed);
    Notification::assertSentTimes(RestoreSuccessNotification::class, 1);
});

test('it records a verified checksum from the job logs', function () {
    $restore = Restore::factory()->withStatus('running')->create();
    $restore->job->log('Checksum verified', 'success');

    CompleteRestoreAction::run($restore);

    expect($restore->fresh()->checksum_verified)->toBeTrue();
});

test('it leaves the checksum unverified when the job logs have no success line', function () {
    $restore = Restore::factory()->withStatus('running')->create();
    $restore->job->log('No checksum recorded for this snapshot, skipping integrity check', 'warning');

    CompleteRestoreAction::run($restore);

    expect($restore->fresh()->checksum_verified)->toBeFalse();
});

test('a restore cancelled before completion keeps its checksum unverified', function () {
    $restore = Restore::factory()->withStatus('running')->create();
    $restore->job->log('Checksum verified', 'success');
    $restore->job->cancel('Alice');

    expect(fn () => CompleteRestoreAction::run($restore))->toThrow(JobCancelledException::class);

    expect($restore->fresh()->checksum_verified)->toBeFalse();
});
