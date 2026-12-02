<?php

use App\Actions\Snapshot\DispatchSnapshotDeletionAction;
use App\Enums\Ability;
use App\Enums\BackupJobStatus;
use App\Enums\SnapshotFileStatus;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Snapshot;
use App\Models\User;
use App\Models\Volume;
use App\Services\Backup\BackupJobFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Every ability the snapshot list gates something on: delete-snapshots
 * (delete, lock), operate-restores (restore), run-backups (comment, cancel),
 * download-snapshots (download).
 */
function snapshotOperator(): User
{
    return User::factory()->withAbilities([
        Ability::DeleteSnapshots->value,
        Ability::OperateRestores->value,
        Ability::RunBackups->value,
        Ability::DownloadSnapshots->value,
    ])->create();
}

/**
 * A completed snapshot stored on two local volumes.
 */
function multiVolumeSnapshot(): Snapshot
{
    $volumeA = Volume::factory()->local()->create(['name' => 'Primary Local']);
    $volumeB = Volume::factory()->local()->create(['name' => 'Offsite Local']);
    $server = DatabaseServer::factory()->create(['name' => 'Multi Server', 'database_names' => ['multi_db']]);
    $server->backups->first()->volumes()->sync([$volumeA->id, $volumeB->id]);

    $snapshot = app(BackupJobFactory::class)->createSnapshots($server->backups->first()->fresh(), 'manual')[0];
    $snapshot->update(['filename' => 'multi.sql.gz', 'file_size' => 2048]);
    $snapshot->files()->update(['status' => SnapshotFileStatus::Completed]);
    $snapshot->job->markCompleted();

    return $snapshot->fresh();
}

describe('index', function () {
    test('any member lists the snapshots, without the actions they may not take', function () {
        $server = DatabaseServer::factory()->create(['name' => 'Production', 'database_names' => ['app']]);
        Snapshot::factory()->forServer($server)->withFile()->create(['database_name' => 'visible_db', 'comment' => 'Before the upgrade', 'locked' => true, 'created_at' => now()->subMinutes(3)]);
        $running = Snapshot::factory()->forServer($server)->withFile()->create(['database_name' => 'running_db', 'created_at' => now()->subMinutes(2)]);
        $running->job->markRunning();
        Snapshot::factory()->forServer($server)->fileMissing()->create(['database_name' => 'missing_db', 'created_at' => now()->subMinute()]);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('snapshots.index', ['sort' => 'created_at', 'direction' => 'asc']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('snapshot/index')
                ->where('can.bulkDelete', false)
                ->has('snapshots.data', 3)
                ->where('snapshots.data.0.databaseName', 'visible_db')
                ->where('snapshots.data.0.server.name', 'Production')
                ->where('snapshots.data.0.status', 'completed')
                ->where('snapshots.data.0.locked', true)
                ->where('snapshots.data.0.comment', 'Before the upgrade')
                ->where('snapshots.data.0.can', [
                    'restore' => false, 'download' => false, 'delete' => false, 'deleteIfUnlocked' => false, 'lock' => false, 'comment' => false,
                ])
                ->where('snapshots.data.1.status', 'running')
                ->where('snapshots.data.1.job.can.cancel', false)
                ->whereNot('snapshots.data.2.missingFile', null)
                ->has('options.servers', 1)
                ->where('linkedJob', ['id' => null, 'error' => null])
            );

        exportPageFixture($response);
    });

    test('an operator gets every action a row allows', function () {
        multiVolumeSnapshot()->forceFill(['created_at' => now()->subMinutes(3)])->save();
        $pending = pendingSnapshot(DatabaseServer::factory()->create(['database_names' => ['queued_db']]));
        $pending->forceFill(['created_at' => now()->subMinutes(2)])->save();
        Snapshot::factory()->withFile()->create(['database_name' => 'kept_db', 'locked' => true, 'created_at' => now()->subMinute()]);

        $response = $this->actingAs(snapshotOperator())
            ->get(route('snapshots.index', ['sort' => 'created_at', 'direction' => 'asc']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.bulkDelete', true)
                ->where('snapshots.data.0.can', [
                    'restore' => true, 'download' => true, 'delete' => true, 'deleteIfUnlocked' => false, 'lock' => true, 'comment' => true,
                ])
                ->has('snapshots.data.0.downloads', 2)
                ->where('snapshots.data.0.downloads.0.volumeName', 'Primary Local')
                ->where('snapshots.data.1.id', $pending->id)
                ->where('snapshots.data.1.status', 'pending')
                ->where('snapshots.data.1.job.can.cancel', true)
                ->where('snapshots.data.1.can.delete', false)
                ->where('snapshots.data.2.can.delete', false)
                ->where('snapshots.data.2.can.deleteIfUnlocked', true)
            );

        exportPageFixture($response, 'operator');
    });

    test('a redis snapshot is never offered for an automated restore', function () {
        $redis = DatabaseServer::factory()->create(['database_type' => 'redis', 'database_names' => ['0']]);
        Snapshot::factory()->forServer($redis)->withFile()->create();

        $this->actingAs(snapshotOperator())
            ->get(route('snapshots.index'))
            ->assertInertia(fn (Assert $page) => $page->where('snapshots.data.0.can.restore', false));
    });

    test('the search matches the database, the comment and the id', function (string $field) {
        $needle = Snapshot::factory()->withFile()->create(['database_name' => 'needle_db', 'comment' => 'Before upgrading to 1.37']);
        Snapshot::factory()->withFile()->create(['database_name' => 'haystack_db', 'comment' => 'Routine weekly backup']);

        $search = ['database' => 'needle', 'comment' => 'upgrading', 'id' => $needle->id][$field];

        $this->actingAs(User::factory()->create())
            ->get(route('snapshots.index', ['search' => $search]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.values.search', $search)
                ->has('snapshots.data', 1)
                ->where('snapshots.data.0.databaseName', 'needle_db')
            );
    })->with(['database', 'comment', 'id']);

    test('the server, type, status and flag filters narrow the list', function () {
        $alpha = DatabaseServer::factory()->create(['database_type' => 'mysql', 'database_names' => ['alpha_db']]);
        $beta = DatabaseServer::factory()->create(['database_type' => 'postgres', 'database_names' => ['beta_db']]);
        Snapshot::factory()->forServer($alpha)->withFile()->create(['database_name' => 'alpha_db', 'locked' => true]);
        Snapshot::factory()->forServer($beta)->withFile()->create(['database_name' => 'beta_db']);
        $failed = Snapshot::factory()->forServer($beta)->withFile()->create(['database_name' => 'failed_db']);
        $failed->job->update(['status' => BackupJobStatus::Failed]);
        Snapshot::factory()->forServer($beta)->fileMissing()->create(['database_name' => 'gone_db']);

        $listed = fn (array $query) => collect($this->get(route('snapshots.index', $query))->viewData('page')['props']['snapshots']['data'])
            ->pluck('databaseName')->sort()->values()->all();

        $this->actingAs(User::factory()->create());

        expect($listed(['serverFilter' => $alpha->id]))->toBe(['alpha_db'])
            ->and($listed(['dbTypeFilter' => 'mysql']))->toBe(['alpha_db'])
            ->and($listed(['statusFilter' => 'failed']))->toBe(['failed_db'])
            ->and($listed(['flagFilter' => 'locked']))->toBe(['alpha_db'])
            ->and($listed(['flagFilter' => 'missing']))->toBe(['gone_db']);
    });

    test('a link sent before the flag filter existed still shows the missing files', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('snapshots.index', ['fileMissing' => '1']))
            ->assertInertia(fn (Assert $page) => $page->where('filters.values.flagFilter', 'missing'));
    });

    test('sorting by status orders by the job status', function () {
        Snapshot::factory()->withFile()->create(['database_name' => 'completed_db']);
        Snapshot::factory()->withFile()->create(['database_name' => 'failed_db', 'backup_job_id' => BackupJob::create(['status' => 'failed'])->id]);

        $this->actingAs(User::factory()->create());

        $this->get(route('snapshots.index', ['sort' => 'status', 'direction' => 'asc']))
            ->assertInertia(fn (Assert $page) => $page->where('snapshots.data.0.databaseName', 'completed_db'));
        $this->get(route('snapshots.index', ['sort' => 'status', 'direction' => 'desc']))
            ->assertInertia(fn (Assert $page) => $page->where('snapshots.data.0.databaseName', 'failed_db'));
    });

    test('unknown filter values are rejected', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('snapshots.index', ['sort' => 'filename', 'flagFilter' => 'all', 'statusFilter' => 'done']))
            ->assertSessionHasErrors(['sort', 'flagFilter', 'statusFilter']);
    });

    test('the poll reloads only the snapshot list', function () {
        Snapshot::factory()->withFile()->create();

        $this->actingAs(User::factory()->create())
            ->get(route('snapshots.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->reloadOnly(['snapshots'], fn (Assert $reload) => $reload->has('snapshots.data', 1)->missing('options'))
            );
    });

    test('another organization\'s snapshots are not listed', function () {
        foreignSnapshot();

        $this->actingAs(User::factory()->create())
            ->get(route('snapshots.index'))
            ->assertInertia(fn (Assert $page) => $page->has('snapshots.data', 0));
    });

    describe('a job linked from a notification', function () {
        test('opens its logs', function () {
            $job = Snapshot::factory()->create()->job;

            $this->actingAs(User::factory()->create())
                ->get(route('snapshots.index', ['job' => $job->id]))
                ->assertInertia(fn (Assert $page) => $page->where('linkedJob', ['id' => $job->id, 'error' => null]));
        });

        test('that does not exist is reported on the page', function () {
            $this->actingAs(User::factory()->create())
                ->get(route('snapshots.index', ['job' => 'invalid_id']))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page->where('linkedJob', ['id' => null, 'error' => 'Job not found: invalid_id']));
        });

        test('of another organization opens for one of its members', function () {
            $user = User::factory()->create();
            $otherOrg = Organization::factory()->create();
            attachUserToOrg($user, $otherOrg, 'member');
            $job = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['organization_id' => $otherOrg->id]))->create()->job;

            $this->actingAs($user)
                ->get(route('snapshots.index', ['job' => $job->id]))
                ->assertInertia(fn (Assert $page) => $page->where('linkedJob.id', $job->id));
        });

        test('of another organization is forbidden to anyone else', function () {
            $this->actingAs(User::factory()->create())
                ->get(route('snapshots.index', ['job' => foreignSnapshot()->job->id]))
                ->assertForbidden();
        });
    });
});

describe('destroy', function () {
    test('delete-snapshots allows deleting a snapshot, in the background', function () {
        Queue::fake();
        $snapshot = Snapshot::factory()->withFile()->create();

        $this->actingAs(User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create())
            ->from(route('snapshots.index'))
            ->delete(route('snapshots.destroy', $snapshot))
            ->assertRedirect(route('snapshots.index'))
            ->assertInertiaFlash('toast.type', 'success');

        expect($snapshot->fresh()->deleting)->toBeTrue();
    });

    test('the deletion keeps the files when asked', function () {
        $snapshot = Snapshot::factory()->withFile()->create();
        DispatchSnapshotDeletionAction::shouldRun()->once()
            ->withArgs(fn (Builder $query, bool $keepFiles) => $keepFiles && $query->pluck('id')->all() === [$snapshot->id])
            ->andReturn(1);

        $this->actingAs(User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create())
            ->delete(route('snapshots.destroy', $snapshot), ['keep_files' => true]);
    });

    test('without delete-snapshots, deleting a snapshot is forbidden', function () {
        $snapshot = Snapshot::factory()->withFile()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::DeleteSnapshots->value)->create())
            ->delete(route('snapshots.destroy', $snapshot))
            ->assertForbidden();

        expect($snapshot->fresh()->deleting)->toBeFalse();
    });

    test('a locked snapshot cannot be deleted even with delete-snapshots', function () {
        $snapshot = Snapshot::factory()->withFile()->create(['locked' => true]);

        $this->actingAs(User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create())
            ->delete(route('snapshots.destroy', $snapshot))
            ->assertForbidden();
    });

    test('another organization\'s snapshot cannot be deleted', function () {
        $foreign = foreignSnapshot();

        $this->actingAs(User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create())
            ->delete(route('snapshots.destroy', $foreign))
            ->assertNotFound();

        expect(Snapshot::withoutGlobalScopes()->find($foreign->id)->deleting)->toBeFalse();
    });

    test('the demo user deleting a snapshot leaves it in place', function () {
        config(['app.demo_mode' => true]);
        $demo = User::factory()->withAbilities([Ability::DeleteSnapshots->value])->create(['email' => User::DEMO_EMAIL]);
        $snapshot = Snapshot::factory()->withFile()->create();
        DispatchSnapshotDeletionAction::shouldRun()->never();

        $this->actingAs($demo)
            ->delete(route('snapshots.destroy', $snapshot))
            ->assertInertiaFlash('toast.type', 'warning');

        expect($snapshot->fresh()->deleting)->toBeFalse();
    });
});
