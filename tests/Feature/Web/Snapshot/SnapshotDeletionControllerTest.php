<?php

use App\Actions\Snapshot\DispatchSnapshotDeletionAction;
use App\Enums\Ability;
use App\Enums\BackupJobStatus;
use App\Models\Snapshot;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

function snapshotDeleter(): User
{
    return User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create();
}

describe('the confirmation', function () {
    test('counts what the selection deletes and what it skips', function () {
        $deletable = Snapshot::factory()->withFile()->create();
        $locked = Snapshot::factory()->withFile()->create(['locked' => true]);
        $running = Snapshot::factory()->withFile()->create();
        $running->job->update(['status' => BackupJobStatus::Running]);

        $this->actingAs(snapshotDeleter())
            ->getJson(route('snapshot-deletions.create', ['ids' => [$deletable->id, $locked->id, $running->id]]))
            ->assertOk()
            ->assertExactJson(['selected' => 3, 'deletable' => 1, 'skipped' => 2]);
    });

    test('counts every snapshot matching the filters', function () {
        Snapshot::factory()->withFile()->count(2)->create(['database_name' => 'orders_db']);
        Snapshot::factory()->withFile()->create(['database_name' => 'users_db']);

        $this->actingAs(snapshotDeleter())
            ->getJson(route('snapshot-deletions.create', ['all_matching' => 1, 'search' => 'orders']))
            ->assertJsonPath('deletable', 2);
    });

    test('ignores another organization\'s snapshots', function () {
        $this->actingAs(snapshotDeleter())
            ->getJson(route('snapshot-deletions.create', ['ids' => [foreignSnapshot()->id]]))
            ->assertJsonPath('selected', 0);
    });

    test('needs a selection', function () {
        $this->actingAs(snapshotDeleter())
            ->getJson(route('snapshot-deletions.create'))
            ->assertJsonValidationErrors('ids');
    });
});

describe('deleting the selection', function () {
    test('delete-snapshots allows deleting the ticked snapshots, skipping locked and running ones', function () {
        Queue::fake();
        $selected = Snapshot::factory()->withFile()->create();
        $locked = Snapshot::factory()->withFile()->create(['locked' => true]);
        $running = Snapshot::factory()->withFile()->create();
        $running->job->update(['status' => BackupJobStatus::Running]);
        $untouched = Snapshot::factory()->withFile()->create();

        $this->actingAs(snapshotDeleter())
            ->post(route('snapshot-deletions.store'), ['ids' => [$selected->id, $locked->id, $running->id]])
            ->assertInertiaFlash('toast.message', '1 snapshot will be deleted in the background.');

        expect($selected->fresh()->deleting)->toBeTrue()
            ->and($locked->fresh()->deleting)->toBeFalse()
            ->and($running->fresh()->deleting)->toBeFalse()
            ->and($untouched->fresh()->deleting)->toBeFalse();
    });

    test('every snapshot matching the filters is deleted, and only those', function () {
        $matching = Snapshot::factory()->withFile()->count(2)->create(['database_name' => 'orders_db']);
        $other = Snapshot::factory()->withFile()->create(['database_name' => 'users_db']);

        $this->actingAs(snapshotDeleter())
            ->post(route('snapshot-deletions.store'), ['all_matching' => true, 'search' => 'orders', 'keep_files' => true]);

        expect(Snapshot::whereKey($matching->pluck('id'))->count())->toBe(0)
            ->and(Snapshot::find($other->id))->not->toBeNull();
    });

    test('the files are kept when asked', function () {
        $snapshot = Snapshot::factory()->withFile()->create();
        DispatchSnapshotDeletionAction::shouldRun()->once()->withArgs(fn ($query, bool $keepFiles) => $keepFiles)->andReturn(1);

        $this->actingAs(snapshotDeleter())
            ->post(route('snapshot-deletions.store'), ['ids' => [$snapshot->id], 'keep_files' => true]);
    });

    test('without delete-snapshots, deleting a selection is forbidden', function () {
        $snapshot = Snapshot::factory()->withFile()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::DeleteSnapshots->value)->create())
            ->post(route('snapshot-deletions.store'), ['ids' => [$snapshot->id]])
            ->assertForbidden();

        $this->getJson(route('snapshot-deletions.create', ['ids' => [$snapshot->id]]))->assertForbidden();

        expect($snapshot->fresh()->deleting)->toBeFalse();
    });

    test('another organization\'s snapshot is left alone', function () {
        $foreign = foreignSnapshot();

        $this->actingAs(snapshotDeleter())
            ->post(route('snapshot-deletions.store'), ['ids' => [$foreign->id]]);

        expect(Snapshot::withoutGlobalScopes()->find($foreign->id)->deleting)->toBeFalse();
    });

    test('the demo user deleting a selection leaves it in place', function () {
        config(['app.demo_mode' => true]);
        $demo = User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create(['email' => User::DEMO_EMAIL]);
        $snapshot = Snapshot::factory()->withFile()->create();

        $this->actingAs($demo)
            ->post(route('snapshot-deletions.store'), ['ids' => [$snapshot->id]])
            ->assertInertiaFlash('toast.type', 'warning');

        expect($snapshot->fresh()->deleting)->toBeFalse();
    });
});
