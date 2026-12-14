<?php

use App\Enums\Ability;
use App\Jobs\CleanupExpiredSnapshotsJob;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

test('manage-backup-settings runs the snapshot cleanup now', function () {
    Queue::fake();

    $this->actingAs(User::factory()->withAbilities([Ability::ManageBackupSettings->value])->create())
        ->post(route('snapshot-cleanups.store'))
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Snapshot cleanup job dispatched.');

    Queue::assertPushed(CleanupExpiredSnapshotsJob::class);
});

test('without manage-backup-settings, running the cleanup is forbidden', function () {
    Queue::fake();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageBackupSettings->value)->create())
        ->post(route('snapshot-cleanups.store'))
        ->assertForbidden();

    Queue::assertNothingPushed();
});
