<?php

use App\Enums\Ability;
use App\Jobs\VerifySnapshotFileJob;
use App\Models\User;
use App\Services\CurrentOrganization;
use Illuminate\Support\Facades\Queue;

test('manage-backup-settings verifies the current organization\'s snapshot files now', function () {
    Queue::fake();

    $this->actingAs(User::factory()->withAbilities([Ability::ManageBackupSettings->value])->create())
        ->post(route('snapshot-file-verifications.store'))
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Snapshot file verification job dispatched.');

    Queue::assertPushed(VerifySnapshotFileJob::class, fn (VerifySnapshotFileJob $job) => $job->organizationId === app(CurrentOrganization::class)->id());
});

test('without manage-backup-settings, running the verification is forbidden', function () {
    Queue::fake();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageBackupSettings->value)->create())
        ->post(route('snapshot-file-verifications.store'))
        ->assertForbidden();

    Queue::assertNothingPushed();
});
