<?php

use App\Enums\Ability;
use App\Enums\BackupJobStatus;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;

describe('a backup', function () {
    test('run-backups allows cancelling it while in progress', function () {
        $job = pendingSnapshot(DatabaseServer::factory()->create(['database_names' => ['testdb']]))->job;

        $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
            ->from(route('snapshots.index'))
            ->post(route('backup-jobs.cancellation.store', $job))
            ->assertRedirect(route('snapshots.index'))
            ->assertInertiaFlash('toast.type', 'success');

        expect($job->fresh()->status)->toBe(BackupJobStatus::Cancelled);
    });

    test('without run-backups, cancelling it is forbidden', function () {
        $job = pendingSnapshot(DatabaseServer::factory()->create(['database_names' => ['testdb']]))->job;

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::RunBackups->value)->create())
            ->post(route('backup-jobs.cancellation.store', $job))
            ->assertForbidden();

        expect($job->fresh()->status)->toBe(BackupJobStatus::Pending);
    });

    test('a finished one is reported as finished', function () {
        $job = Snapshot::factory()->withFile()->create()->job;

        $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
            ->post(route('backup-jobs.cancellation.store', $job))
            ->assertInertiaFlash('toast.type', 'error');

        expect($job->fresh()->status)->toBe(BackupJobStatus::Completed);
    });

    test('another organization\'s one cannot be cancelled', function () {
        $job = foreignSnapshot()->job;
        $job->update(['status' => BackupJobStatus::Pending]);

        $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
            ->post(route('backup-jobs.cancellation.store', $job))
            ->assertForbidden();

        expect($job->fresh()->status)->toBe(BackupJobStatus::Pending);
    });
});

describe('a restore', function () {
    test('operate-restores allows cancelling it while in progress', function () {
        $restore = Restore::factory()->withStatus('running')->create();

        $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
            ->post(route('backup-jobs.cancellation.store', $restore->job))
            ->assertInertiaFlash('toast.type', 'success');

        expect($restore->job->fresh()->status)->toBe(BackupJobStatus::Cancelled);
    });

    test('without operate-restores, cancelling it is forbidden', function () {
        $restore = Restore::factory()->withStatus('running')->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
            ->post(route('backup-jobs.cancellation.store', $restore->job))
            ->assertForbidden();

        expect($restore->job->fresh()->status)->toBe(BackupJobStatus::Running);
    });
});
