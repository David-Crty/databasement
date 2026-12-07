<?php

use App\Enums\Ability;
use App\Models\Snapshot;
use App\Models\User;

test('delete-snapshots allows locking a snapshot against cleanup, and unlocking it', function () {
    $snapshot = Snapshot::factory()->withFile()->create();
    $this->actingAs(User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create());

    $this->post(route('snapshots.lock.store', $snapshot))->assertInertiaFlash('toast.type', 'success');
    expect($snapshot->fresh()->locked)->toBeTrue();

    $this->delete(route('snapshots.lock.destroy', $snapshot))->assertInertiaFlash('toast.type', 'success');
    expect($snapshot->fresh()->locked)->toBeFalse();
});

test('without delete-snapshots, locking a snapshot is forbidden', function () {
    $snapshot = Snapshot::factory()->withFile()->create();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::DeleteSnapshots->value)->create())
        ->post(route('snapshots.lock.store', $snapshot))
        ->assertForbidden();

    expect($snapshot->fresh()->locked)->toBeFalse();
});

test('another organization\'s snapshot cannot be unlocked', function () {
    $foreign = foreignSnapshot();
    $foreign->update(['locked' => true]);

    $this->actingAs(User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create())
        ->delete(route('snapshots.lock.destroy', $foreign))
        ->assertNotFound();

    expect(Snapshot::withoutGlobalScopes()->find($foreign->id)->locked)->toBeTrue();
});
