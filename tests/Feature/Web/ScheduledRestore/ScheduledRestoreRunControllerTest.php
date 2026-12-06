<?php

use App\Enums\Ability;
use App\Jobs\ProcessRestoreJob;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\ScheduledRestore;
use App\Models\Snapshot;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    Queue::fake();
});

test('operate-restores allows running a scheduled restore now', function () {
    $scheduled = createScheduledRestore();
    Snapshot::factory()->forServer($scheduled->sourceServer)->create(['database_name' => 'app']);

    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->post(route('scheduled-restores.runs.store', $scheduled))
        ->assertInertiaFlash('toast.type', 'success');

    Queue::assertPushed(ProcessRestoreJob::class, 1);
    expect(Restore::where('scheduled_restore_id', $scheduled->id)->exists())->toBeTrue();
});

test('a disabled one runs too and stays disabled', function () {
    $scheduled = createScheduledRestore(['enabled' => false]);
    Snapshot::factory()->forServer($scheduled->sourceServer)->create(['database_name' => 'app']);

    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->post(route('scheduled-restores.runs.store', $scheduled));

    Queue::assertPushed(ProcessRestoreJob::class, 1);
    expect($scheduled->fresh()->enabled)->toBeFalse();
});

test('without a snapshot to restore, the run is skipped with a warning', function () {
    $scheduled = createScheduledRestore();

    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->post(route('scheduled-restores.runs.store', $scheduled))
        ->assertInertiaFlash('toast.type', 'warning')
        ->assertInertiaFlash('toast.message', 'No snapshot is available to restore from yet.');

    Queue::assertNothingPushed();
    expect($scheduled->refresh()->last_skip_reason)->toBe(ScheduledRestore::SKIP_NO_SNAPSHOT);
});

test('a run the target rejects comes back as an error', function () {
    $scheduled = createScheduledRestore();
    Snapshot::factory()->forServer($scheduled->sourceServer)->create(['database_name' => 'app']);
    makeAppDatabaseServer($scheduled->targetServer, 'restored_db');

    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->post(route('scheduled-restores.runs.store', $scheduled))
        ->assertSessionHasErrors('schema_name');

    Queue::assertNothingPushed();
});

test('without operate-restores, running is forbidden', function () {
    $scheduled = createScheduledRestore();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
        ->post(route('scheduled-restores.runs.store', $scheduled))
        ->assertForbidden();
});

test('another organization\'s scheduled restore cannot be run', function () {
    [$org, $source] = foreignServer('mysql');
    $foreign = createScheduledRestore(['source' => $source, 'target' => DatabaseServer::factory()->create(['organization_id' => $org->id, 'database_type' => 'mysql'])]);

    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create())
        ->post(route('scheduled-restores.runs.store', $foreign))
        ->assertNotFound();
});
