<?php

use App\Actions\Restore\TriggerRestoreAction;
use App\Enums\Ability;
use App\Enums\BackupJobStatus;
use App\Jobs\ProcessRestoreJob;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;
use App\Models\Volume;
use App\Services\Backup\DTO\RestoreOptions;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

function restoreOperator(): User
{
    return User::factory()->withAbilities([Ability::OperateRestores->value])->create();
}

/**
 * @param  array{snapshot?: Snapshot, target?: DatabaseServer, schema_name?: string, status?: string}  $attributes
 */
function restoreRecord(array $attributes = []): Restore
{
    $snapshot = $attributes['snapshot'] ?? Snapshot::factory()->withFile()->create();

    return Restore::factory()
        ->withStatus($attributes['status'] ?? 'completed')
        ->create(array_filter([
            'snapshot_id' => $snapshot->id,
            'target_server_id' => ($attributes['target'] ?? null)?->id,
            'schema_name' => $attributes['schema_name'] ?? null,
        ]));
}

describe('index', function () {
    test('any member lists the restores, without the actions they may not take', function () {
        $source = DatabaseServer::factory()->create(['name' => 'Source', 'database_names' => ['app']]);
        $target = DatabaseServer::factory()->create(['name' => 'Staging']);
        $restore = restoreRecord(['snapshot' => Snapshot::factory()->forServer($source)->withFile()->create(['database_name' => 'app']), 'target' => $target, 'schema_name' => 'visible_schema']);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('restores.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('restore/index')
                ->where('can.create', false)
                ->has('restores.data', 1)
                ->where('restores.data.0.source.databaseName', 'app')
                ->where('restores.data.0.source.server.name', 'Source')
                ->where('restores.data.0.target', ['schemaName' => 'visible_schema', 'server' => ['id' => $target->id, 'name' => 'Staging']])
                ->where('restores.data.0.restoreTarget', 'Staging / visible_schema')
                ->where('restores.data.0.rerun', null)
                ->where('restores.data.0.can.delete', false)
                ->where('restores.data.0.job.id', $restore->backup_job_id)
            );

        exportPageFixture($response);
    });

    test('operate-restores allows starting, re-running and deleting restores', function () {
        $snapshot = Snapshot::factory()->withFile()->create(['database_name' => 'app']);
        $target = DatabaseServer::factory()->create(['database_type' => $snapshot->database_type]);
        $scheduled = createScheduledRestore(['name' => 'Nightly staging refresh']);
        Restore::factory()->withStatus('running')->create([
            'snapshot_id' => $snapshot->id,
            'target_server_id' => $target->id,
            'schema_name' => 'previous_schema',
            'options' => ['force_database' => true, 'owner_user' => 'postgres'],
            'scheduled_restore_id' => $scheduled->id,
        ]);

        $response = $this->actingAs(restoreOperator())
            ->get(route('restores.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.create', true)
                ->where('restores.data.0.status', 'running')
                ->where('restores.data.0.job.can.cancel', true)
                ->where('restores.data.0.scheduledRestore', 'Nightly staging refresh')
                ->where('restores.data.0.rerun', [
                    'snapshotId' => $snapshot->id,
                    'targetServerId' => $target->id,
                    'schemaName' => 'previous_schema',
                    'snapshotFileId' => null,
                    'options' => ['forceDatabase' => true, 'ownerUser' => 'postgres', 'parallelRestore' => false],
                ])
                ->where('restores.data.0.can.delete', true)
            );

        exportPageFixture($response, 'operator');
    });

    test('the search matches the schema, the restore id and the snapshot id', function (string $field) {
        $snapshot = Snapshot::factory()->withFile()->create();
        $needle = restoreRecord(['snapshot' => $snapshot, 'schema_name' => 'needle_schema']);
        restoreRecord(['schema_name' => 'haystack_schema']);

        $search = ['schema' => 'needle', 'restore id' => $needle->id, 'snapshot id' => $snapshot->id][$field];

        $this->actingAs(User::factory()->create())
            ->get(route('restores.index', ['search' => $search]))
            ->assertInertia(fn (Assert $page) => $page->has('restores.data', 1)->where('restores.data.0.target.schemaName', 'needle_schema'));
    })->with(['schema', 'restore id', 'snapshot id']);

    test('the source, target, type and status filters narrow the list', function () {
        $mysql = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $postgres = DatabaseServer::factory()->create(['database_type' => 'postgres']);
        $target = DatabaseServer::factory()->create();
        restoreRecord(['snapshot' => Snapshot::factory()->forServer($mysql)->withFile()->create(), 'target' => $target, 'schema_name' => 'from_mysql']);
        restoreRecord(['snapshot' => Snapshot::factory()->forServer($postgres)->withFile()->create(), 'schema_name' => 'from_postgres', 'status' => 'failed']);

        $listed = fn (array $query) => collect($this->get(route('restores.index', $query))->viewData('page')['props']['restores']['data'])
            ->pluck('target.schemaName')->all();

        $this->actingAs(User::factory()->create());

        expect($listed(['sourceServerFilter' => $mysql->id]))->toBe(['from_mysql'])
            ->and($listed(['targetServerFilter' => $target->id]))->toBe(['from_mysql'])
            ->and($listed(['dbTypeFilter' => 'postgres']))->toBe(['from_postgres'])
            ->and($listed(['statusFilter' => 'failed']))->toBe(['from_postgres']);
    });

    test('the poll reloads only the restore list', function () {
        restoreRecord();

        $this->actingAs(User::factory()->create())
            ->get(route('restores.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->reloadOnly(['restores'], fn (Assert $reload) => $reload->has('restores.data', 1)->missing('options'))
            );
    });

    test('another organization\'s restores are not listed', function () {
        restoreRecord(['schema_name' => 'own_schema']);
        foreignRestore();

        $this->actingAs(User::factory()->create())
            ->get(route('restores.index'))
            ->assertInertia(fn (Assert $page) => $page->has('restores.data', 1)->where('restores.data.0.target.schemaName', 'own_schema'));
    });

    test('a job linked from a notification opens, unless it belongs to an organization the user is not in', function () {
        $restore = restoreRecord();
        $this->actingAs(User::factory()->create());

        $this->get(route('restores.index', ['job' => $restore->job->id]))
            ->assertInertia(fn (Assert $page) => $page->where('linkedJob.id', $restore->job->id));

        $this->get(route('restores.index', ['job' => foreignRestore()->job->id]))
            ->assertForbidden();
    });
});

describe('store', function () {
    test('operate-restores allows restoring a snapshot onto a server, on the queue', function () {
        Queue::fake();
        $target = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->withFile()->create();

        $this->actingAs(restoreOperator())
            ->from(route('restores.index'))
            ->post(route('restores.store'), ['snapshot_id' => $snapshot->id, 'target_server_id' => $target->id, 'schema_name' => 'restored_db'])
            ->assertRedirect(route('restores.index'))
            ->assertInertiaFlash('toast.type', 'success');

        Queue::assertPushed(ProcessRestoreJob::class, 1);
        $restore = Restore::where('snapshot_id', $snapshot->id)->sole();
        expect($restore->target_server_id)->toBe($target->id)
            ->and($restore->schema_name)->toBe('restored_db')
            ->and($restore->job->status)->toBe(BackupJobStatus::Pending);
    });

    test('the chosen copy and the options reach the restore', function () {
        $target = DatabaseServer::factory()->create(['database_type' => 'postgres']);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'postgres']))
            ->onVolumes(Volume::factory()->local()->create(), Volume::factory()->local()->create())
            ->create();
        $copy = $snapshot->files()->latest('id')->firstOrFail();
        $user = restoreOperator();

        TriggerRestoreAction::shouldRun()->once()
            ->withArgs(fn (Snapshot $restored, DatabaseServer $onto, string $schema, RestoreOptions $options, ?string $fileId, ?int $userId) => $restored->is($snapshot)
                && $onto->is($target)
                && $schema === 'restored_db'
                && $options->ownerUser === 'webapp'
                && $options->parallelRestore
                && ! $options->forceDatabase
                && $fileId === $copy->id
                && $userId === $user->id)
            ->andReturn(new Restore);

        $this->actingAs($user)->post(route('restores.store'), [
            'snapshot_id' => $snapshot->id,
            'target_server_id' => $target->id,
            'schema_name' => 'restored_db',
            'snapshot_file_id' => $copy->id,
            'options' => ['force_database' => false, 'owner_user' => 'webapp', 'parallel_restore' => true],
        ]);
    });

    test('a copy of another snapshot is rejected', function () {
        Queue::fake();
        $target = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->withFile()->create();

        $this->actingAs(restoreOperator())
            ->post(route('restores.store'), [
                'snapshot_id' => $snapshot->id,
                'target_server_id' => $target->id,
                'schema_name' => 'restored_db',
                'snapshot_file_id' => Snapshot::factory()->create()->files()->firstOrFail()->id,
            ])
            ->assertSessionHasErrors('snapshot_file_id');

        Queue::assertNothingPushed();
    });

    test('restoring over the application database is refused', function () {
        Queue::fake();
        $target = DatabaseServer::factory()->create(['database_type' => 'mysql', 'host' => '127.0.0.1', 'port' => 3306]);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->withFile()->create();
        makeAppDatabaseServer($target, 'databasement_app');

        $this->actingAs(restoreOperator())
            ->post(route('restores.store'), ['snapshot_id' => $snapshot->id, 'target_server_id' => $target->id, 'schema_name' => 'databasement_app'])
            ->assertSessionHasErrors('schema_name');

        Queue::assertNotPushed(ProcessRestoreJob::class);
    });

    test('the database name follows the target\'s rules', function () {
        $target = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->withFile()->create();

        $this->actingAs(restoreOperator())
            ->post(route('restores.store'), ['snapshot_id' => $snapshot->id, 'target_server_id' => $target->id, 'schema_name' => ''])
            ->assertSessionHasErrors('schema_name');
    });

    test('without operate-restores, restoring is forbidden', function () {
        Queue::fake();
        $target = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->withFile()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
            ->post(route('restores.store'), ['snapshot_id' => $snapshot->id, 'target_server_id' => $target->id, 'schema_name' => 'restored_db'])
            ->assertForbidden();

        Queue::assertNothingPushed();
    });

    test('another organization\'s snapshot or server cannot be used', function () {
        Queue::fake();
        $target = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->withFile()->create();
        [, $foreignServer] = foreignServer('mysql');
        $this->actingAs(restoreOperator());

        $this->post(route('restores.store'), ['snapshot_id' => foreignSnapshot()->id, 'target_server_id' => $target->id, 'schema_name' => 'exfil_db'])
            ->assertNotFound();
        $this->post(route('restores.store'), ['snapshot_id' => $snapshot->id, 'target_server_id' => $foreignServer->id, 'schema_name' => 'exfil_db'])
            ->assertNotFound();

        Queue::assertNothingPushed();
    });
});

describe('destroy', function () {
    test('operate-restores allows deleting a restore record', function () {
        $restore = restoreRecord();

        $this->actingAs(restoreOperator())
            ->delete(route('restores.destroy', $restore))
            ->assertInertiaFlash('toast.type', 'success');

        expect(Restore::find($restore->id))->toBeNull();
    });

    test('without operate-restores, deleting a restore record is forbidden', function () {
        $restore = restoreRecord();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
            ->delete(route('restores.destroy', $restore))
            ->assertForbidden();

        expect(Restore::find($restore->id))->not->toBeNull();
    });

    test('another organization\'s restore record cannot be deleted', function () {
        $foreign = foreignRestore();

        $this->actingAs(restoreOperator())
            ->delete(route('restores.destroy', $foreign))
            ->assertNotFound();

        expect(Restore::withoutGlobalScopes()->whereKey($foreign->id)->exists())->toBeTrue();
    });
});
