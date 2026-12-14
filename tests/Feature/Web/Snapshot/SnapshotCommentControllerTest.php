<?php

use App\Enums\Ability;
use App\Models\Snapshot;
use App\Models\User;

test('run-backups allows commenting a snapshot', function () {
    $snapshot = Snapshot::factory()->withFile()->create();

    $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
        ->from(route('snapshots.index'))
        ->put(route('snapshots.comment.update', $snapshot), ['comment' => '  Backup before upgrading to version 1.37  '])
        ->assertRedirect(route('snapshots.index'))
        ->assertInertiaFlash('toast.type', 'success');

    expect($snapshot->fresh()->comment)->toBe('Backup before upgrading to version 1.37');
});

test('a blank comment clears it', function () {
    $snapshot = Snapshot::factory()->withFile()->create(['comment' => 'Old note']);

    $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
        ->put(route('snapshots.comment.update', $snapshot), ['comment' => '   ']);

    expect($snapshot->fresh()->comment)->toBeNull();
});

test('a comment is at most 1000 characters', function () {
    $snapshot = Snapshot::factory()->withFile()->create();

    $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
        ->put(route('snapshots.comment.update', $snapshot), ['comment' => str_repeat('a', 1001)])
        ->assertSessionHasErrors('comment');
});

test('without run-backups, the comment is read-only', function () {
    $snapshot = Snapshot::factory()->withFile()->create(['comment' => 'Old note']);

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::RunBackups->value)->create())
        ->put(route('snapshots.comment.update', $snapshot), ['comment' => 'New note'])
        ->assertForbidden();

    expect($snapshot->fresh()->comment)->toBe('Old note');
});

test('another organization\'s snapshot cannot be commented', function () {
    $this->actingAs(User::factory()->withAbilities([Ability::RunBackups->value])->create())
        ->put(route('snapshots.comment.update', foreignSnapshot()), ['comment' => 'x'])
        ->assertNotFound();
});
