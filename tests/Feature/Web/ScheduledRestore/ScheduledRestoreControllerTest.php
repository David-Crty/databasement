<?php

use App\Actions\ScheduledRestore\CreateScheduledRestoreAction;
use App\Enums\Ability;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\ScheduledRestore;
use App\Models\Snapshot;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function scheduledRestoreOperator(): User
{
    return User::factory()->withAbilities([Ability::OperateRestores->value])->create();
}

/**
 * @return array<string, mixed>
 */
function scheduledRestorePayload(DatabaseServer $source, DatabaseServer $target, array $overrides = []): array
{
    return [
        'name' => 'Nightly refresh',
        'source_server_id' => $source->id,
        'source_database_name' => 'app',
        'target_server_id' => $target->id,
        'schema_name' => 'restored_db',
        'backup_schedule_id' => dailySchedule()->id,
        'enabled' => true,
        'options' => ['force_database' => true, 'owner_user' => 'webapp', 'parallel_restore' => false],
        ...$overrides,
    ];
}

describe('index', function () {
    test('any member lists the scheduled restores, without the actions they may not take', function () {
        createScheduledRestore(['name' => 'Nightly staging refresh', 'last_executed_at' => now(), 'last_skip_reason' => ScheduledRestore::SKIP_NO_SNAPSHOT]);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('scheduled-restores.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('scheduled-restore/index')
                ->where('can.create', false)
                ->has('scheduledRestores.data', 1)
                ->where('scheduledRestores.data.0.name', 'Nightly staging refresh')
                ->where('scheduledRestores.data.0.lastRun.status', 'skipped')
                ->where('scheduledRestores.data.0.lastRun.skipReason', 'No snapshot is available to restore from yet.')
                ->where('scheduledRestores.data.0.can', ['run' => false, 'update' => false, 'delete' => false])
            );

        exportPageFixture($response);
    });

    test('operate-restores allows creating, running, editing and deleting, with what the form offers', function () {
        [$source, $target] = createRestoreServerPair('mysql');
        $snapshot = Snapshot::factory()->forServer($source)->withFile()->create(['database_name' => 'app']);
        $scheduled = createScheduledRestore(['name' => 'Nightly', 'source' => $source, 'target' => $target, 'options' => ['owner_user' => 'webapp']]);
        $restore = Restore::factory()->withStatus('completed')->create(['snapshot_id' => $snapshot->id, 'scheduled_restore_id' => $scheduled->id, 'target_server_id' => $target->id]);
        $scheduled->update(['last_executed_at' => now()]);

        $response = $this->actingAs(scheduledRestoreOperator())
            ->get(route('scheduled-restores.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.create', true)
                ->where('scheduledRestores.data.0.can', ['run' => true, 'update' => true, 'delete' => true])
                ->where('scheduledRestores.data.0.lastRun.status', 'completed')
                ->where('scheduledRestores.data.0.lastRun.restoreId', $restore->id)
                ->where('scheduledRestores.data.0.form.target_server_id', $target->id)
                ->where('scheduledRestores.data.0.form.options.owner_user', 'webapp')
                ->where('form.sources.0.value', $source->id)
                ->where('form.sources.0.databases', ['app'])
                ->where('form.sources.0.targetIds', fn ($ids) => collect($ids)->contains($target->id))
            );

        exportPageFixture($response, 'operator');
    });

    test('the search and the filters narrow the list', function () {
        [$source, $target] = createRestoreServerPair('mysql');
        createScheduledRestore(['name' => 'alpha refresh', 'source' => $source, 'target' => $target, 'enabled' => true]);
        createScheduledRestore(['name' => 'beta refresh', 'enabled' => false]);

        $listed = fn (array $query) => collect($this->get(route('scheduled-restores.index', $query))->viewData('page')['props']['scheduledRestores']['data'])
            ->pluck('name')->all();

        $this->actingAs(User::factory()->create());

        expect($listed(['search' => 'alpha']))->toBe(['alpha refresh'])
            ->and($listed(['enabledFilter' => '0']))->toBe(['beta refresh'])
            ->and($listed(['sourceServerFilter' => $source->id]))->toBe(['alpha refresh'])
            ->and($listed(['targetServerFilter' => $target->id]))->toBe(['alpha refresh'])
            ->and($listed(['direction' => 'desc']))->toBe(['beta refresh', 'alpha refresh']);
    });

    test('an unknown sort column is rejected', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('scheduled-restores.index', ['sort' => 'schema_name']))
            ->assertSessionHasErrors('sort');
    });

    test('another organization\'s scheduled restores are not listed', function () {
        [$org, $source] = foreignServer('mysql');
        createScheduledRestore(['source' => $source, 'target' => DatabaseServer::factory()->create(['organization_id' => $org->id])]);

        $this->actingAs(User::factory()->create())
            ->get(route('scheduled-restores.index'))
            ->assertInertia(fn (Assert $page) => $page->has('scheduledRestores.data', 0));
    });
});

describe('store', function () {
    test('operate-restores allows creating a scheduled restore', function () {
        [$source, $target] = createRestoreServerPair('mysql');

        $this->actingAs(scheduledRestoreOperator())
            ->post(route('scheduled-restores.store'), scheduledRestorePayload($source, $target))
            ->assertInertiaFlash('toast.type', 'success');

        $scheduled = ScheduledRestore::where('name', 'Nightly refresh')->sole();
        expect($scheduled->source_server_id)->toBe($source->id)
            ->and($scheduled->target_server_id)->toBe($target->id)
            ->and($scheduled->schema_name)->toBe('restored_db')
            ->and($scheduled->enabled)->toBeTrue()
            ->and($scheduled->getOption('force_database'))->toBeTrue()
            ->and($scheduled->getOption('owner_user'))->toBe('webapp');
    });

    test('the form\'s fields reach the action', function () {
        [$source, $target] = createRestoreServerPair('mysql');
        $payload = scheduledRestorePayload($source, $target, ['options' => ['owner_user' => 'webapp', 'parallel_restore' => true]]);
        CreateScheduledRestoreAction::shouldRun()->once()
            ->withArgs(fn (array $attributes) => $attributes['schema_name'] === 'restored_db'
                && $attributes['options']['owner_user'] === 'webapp'
                && $attributes['options']['parallel_restore'] === true)
            ->andReturn(new ScheduledRestore);

        $this->actingAs(scheduledRestoreOperator())->post(route('scheduled-restores.store'), $payload);
    });

    test('a target of another type than the source is rejected', function () {
        $source = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $target = DatabaseServer::factory()->create(['database_type' => 'postgres']);

        $this->actingAs(scheduledRestoreOperator())
            ->post(route('scheduled-restores.store'), scheduledRestorePayload($source, $target))
            ->assertSessionHasErrors('target_server_id');
    });

    test('every step\'s fields are required, with the form\'s messages', function () {
        $this->actingAs(scheduledRestoreOperator())
            ->post(route('scheduled-restores.store'), [])
            ->assertSessionHasErrors([
                'name',
                'backup_schedule_id' => 'Please select a schedule.',
                'source_server_id' => 'Please select a source server.',
                'source_database_name' => 'Please select the source database.',
                'target_server_id' => 'Please select a target server.',
            ]);
    });

    test('restoring over the application database is refused', function () {
        [$source, $target] = createRestoreServerPair('mysql');
        makeAppDatabaseServer($target, 'databasement_app');

        $this->actingAs(scheduledRestoreOperator())
            ->post(route('scheduled-restores.store'), scheduledRestorePayload($source, $target, ['schema_name' => 'databasement_app']))
            ->assertSessionHasErrors('schema_name');
    });

    test('without operate-restores, creating a scheduled restore is forbidden', function () {
        [$source, $target] = createRestoreServerPair('mysql');

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
            ->post(route('scheduled-restores.store'), scheduledRestorePayload($source, $target))
            ->assertForbidden();
    });

    test('another organization\'s server cannot be the source', function () {
        [, $foreign] = foreignServer('mysql');

        $this->actingAs(scheduledRestoreOperator())
            ->post(route('scheduled-restores.store'), scheduledRestorePayload($foreign, DatabaseServer::factory()->create(['database_type' => 'mysql'])))
            ->assertSessionHasErrors('source_server_id');
    });
});

describe('update and destroy', function () {
    test('operate-restores allows editing a scheduled restore', function () {
        [$source, $target] = createRestoreServerPair('mysql');
        $scheduled = createScheduledRestore(['name' => 'Original name', 'source' => $source, 'target' => $target]);
        $weekly = weeklySchedule();

        $this->actingAs(scheduledRestoreOperator())
            ->put(route('scheduled-restores.update', $scheduled), scheduledRestorePayload($source, $target, ['name' => 'Updated name', 'backup_schedule_id' => $weekly->id]))
            ->assertInertiaFlash('toast.type', 'success');

        expect($scheduled->fresh())->name->toBe('Updated name')->backup_schedule_id->toBe($weekly->id);
    });

    test('without operate-restores, editing is forbidden', function () {
        [$source, $target] = createRestoreServerPair('mysql');
        $scheduled = createScheduledRestore(['source' => $source, 'target' => $target]);

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
            ->put(route('scheduled-restores.update', $scheduled), scheduledRestorePayload($source, $target))
            ->assertForbidden();
    });

    test('operate-restores allows deleting a scheduled restore', function () {
        $scheduled = createScheduledRestore();

        $this->actingAs(scheduledRestoreOperator())
            ->delete(route('scheduled-restores.destroy', $scheduled))
            ->assertInertiaFlash('toast.type', 'success');

        expect(ScheduledRestore::find($scheduled->id))->toBeNull();
    });

    test('without operate-restores, deleting is forbidden', function () {
        $scheduled = createScheduledRestore();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
            ->delete(route('scheduled-restores.destroy', $scheduled))
            ->assertForbidden();
    });

    test('another organization\'s scheduled restore cannot be edited or deleted', function () {
        [$org, $source] = foreignServer('mysql');
        $foreign = createScheduledRestore(['source' => $source, 'target' => DatabaseServer::factory()->create(['organization_id' => $org->id, 'database_type' => 'mysql'])]);
        $this->actingAs(scheduledRestoreOperator());

        $this->put(route('scheduled-restores.update', $foreign), scheduledRestorePayload($source, $source))->assertNotFound();
        $this->delete(route('scheduled-restores.destroy', $foreign))->assertNotFound();
    });
});
