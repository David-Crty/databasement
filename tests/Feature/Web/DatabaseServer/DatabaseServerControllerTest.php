<?php

use App\Actions\DatabaseServer\DeleteDatabaseServerAction;
use App\Enums\Ability;
use App\Exceptions\DatabaseServer\DatabaseServerFilesNotDeletedException;
use App\Facades\AppConfig;
use App\Models\Agent;
use App\Models\Backup;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\NotificationChannel;
use App\Models\Organization;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;
use App\Services\Backup\Databases\DatabaseProvider;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Every ability the server pages gate something on.
 */
function serverOperator(): User
{
    return User::factory()->withAbilities([
        Ability::RunBackups->value,
        Ability::OperateRestores->value,
        Ability::UseAdminer->value,
        Ability::ManageDatabaseServers->value,
    ])->create();
}

describe('index', function () {
    test('any member lists the servers with their backups, counts and notifications, without the actions they may not take', function () {
        $agent = Agent::factory()->create(['name' => 'Edge agent', 'last_heartbeat_at' => now()]);
        $server = DatabaseServer::factory()->withoutBackups()->create([
            'name' => 'Production MySQL',
            'database_type' => 'mysql',
            'host' => 'db.example.com',
            'port' => 3306,
            'description' => 'The main database',
            'agent_id' => $agent->id,
            'notification_trigger' => 'all',
            'notification_channel_selection' => 'selected',
            'created_at' => now()->subDay(),
        ]);
        Backup::factory()->for($server)->selected(['app', 'users'])->create(['retention_days' => 7]);
        $server->notificationChannels()->attach(NotificationChannel::factory()->email()->create(['name' => 'Ops mail']));
        $completed = Snapshot::factory()->forServer($server)->completed()->create();
        Snapshot::factory()->forServer($server)->completed()->create();
        Snapshot::factory()->forServer($server)->failed()->create();
        Restore::factory()->create(['target_server_id' => $server->id, 'snapshot_id' => $completed->id]);
        DatabaseServer::factory()->sqlite()->create(['name' => 'Local SQLite', 'backups_enabled' => false, 'description' => null]);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('database-servers.index', ['sort' => 'name', 'direction' => 'asc']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('database-server/index')
                ->where('can.create', false)
                ->where('filters.sort', ['column' => 'name', 'direction' => 'asc'])
                ->where('notificationChannelsCount', 1)
                ->has('options.types')
                ->has('servers.data', 2)
                ->where('servers.data.1.name', 'Production MySQL')
                ->where('servers.data.1.connectionLabel', 'db.example.com:3306')
                ->where('servers.data.1.agent', ['name' => 'Edge agent', 'online' => true, 'status' => 'online'])
                ->where('servers.data.1.notifications.label', 'All events')
                ->where('servers.data.1.notifications.channels', [['name' => 'Ops mail', 'typeLabel' => 'Email']])
                ->where('servers.data.1.backups.0.chip.databases', 'app, users')
                // Only completed snapshots are counted; a deletion takes them all.
                ->where('servers.data.1.snapshotsCount', 2)
                ->where('servers.data.1.deleteSnapshotCount', 3)
                ->where('servers.data.1.restoresCount', 1)
                ->where('servers.data.1.can', [
                    'backup' => false,
                    'backupConfiguration' => false,
                    'backupDatabases' => false,
                    'restore' => false,
                    'adminer' => false,
                    'update' => false,
                    'toggleBackups' => false,
                    'delete' => false,
                ])
                ->where('servers.data.0.backupsEnabled', false)
            );

        exportPageFixture($response);
    });

    test('an operator may run backups, restore, browse, edit and delete', function () {
        $server = DatabaseServer::factory()->withoutBackups()->create(['name' => 'Production MySQL', 'database_type' => 'mysql', 'host' => 'db.example.com', 'port' => 3306]);
        Backup::factory()->for($server)->selected(['app'])->create();
        DatabaseServer::factory()->redis()->create(['name' => 'Cache', 'created_at' => now()->subDay()]);

        $response = $this->actingAs(serverOperator())
            ->get(route('database-servers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.create', true)
                ->where('servers.data.0.can', [
                    'backup' => true,
                    'backupConfiguration' => true,
                    'backupDatabases' => true,
                    'restore' => true,
                    'adminer' => true,
                    'update' => true,
                    'toggleBackups' => true,
                    'delete' => true,
                ])
                // A Redis backup covers the instance, and Adminer cannot open Redis.
                ->where('servers.data.1.can.backupDatabases', false)
                ->where('servers.data.1.can.adminer', false)
            );

        exportPageFixture($response, 'operator');
    });

    test('Adminer is offered on no server while it is switched off', function () {
        AppConfig::set('app.adminer_enabled', false);
        DatabaseServer::factory()->create(['database_type' => 'mysql']);

        $this->actingAs(serverOperator())
            ->get(route('database-servers.index'))
            ->assertInertia(fn (Assert $page) => $page->where('servers.data.0.can.adminer', false));
    });

    test('the search and the type filter narrow the list', function () {
        DatabaseServer::factory()->create(['name' => 'Production MySQL', 'database_type' => 'mysql']);
        DatabaseServer::factory()->create(['name' => 'Production Postgres', 'database_type' => 'postgres']);
        DatabaseServer::factory()->create(['name' => 'Staging Postgres', 'database_type' => 'postgres']);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.index', ['search' => 'Production', 'dbTypeFilter' => 'postgres']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.values', ['search' => 'Production', 'dbTypeFilter' => 'postgres'])
                ->has('servers.data', 1)
                ->where('servers.data.0.name', 'Production Postgres')
            );
    });

    test('the newest servers come first, ten per page', function () {
        DatabaseServer::factory()->count(11)->create();
        $newest = DatabaseServer::factory()->create(['created_at' => now()->addMinute()]);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', ['column' => 'created_at', 'direction' => 'desc'])
                ->where('servers.data.0.id', $newest->id)
                ->has('servers.data', 10)
                ->where('servers.meta.last_page', 2)
            );
    });

    test('an unknown sort column or type is rejected', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.index', ['sort' => 'password', 'dbTypeFilter' => 'oracle']))
            ->assertSessionHasErrors(['sort', 'dbTypeFilter']);
    });

    test('another organization\'s servers are not listed', function () {
        DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.index'))
            ->assertInertia(fn (Assert $page) => $page->has('servers.data', 0));
    });
});

describe('show', function () {
    test('any member sees the server, its backups and figures, never its password', function () {
        $server = DatabaseServer::factory()->withoutBackups()->create([
            'name' => 'Prod MySQL',
            'database_type' => 'mysql',
            'host' => 'db.example.com',
            'port' => 3307,
            'username' => 'dbuser',
            'password' => 'super-secret-password',
            'description' => 'The main database',
            'extra_config' => ['ssl_enabled' => true, 'dump_flags' => '--single-transaction'],
        ]);
        Backup::factory()->for($server)->selected(['my_app_db'])->create(['retention_days' => 7]);
        Snapshot::factory()->forServer($server)->completed()->create(['file_size' => 1024]);
        Snapshot::factory()->forServer($server)->completed()->create(['file_size' => 2048]);
        Snapshot::factory()->forServer($server)->failed()->create(['file_size' => 4096]);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('database-servers.show', $server))
            ->assertOk()
            ->assertDontSee('super-secret-password')
            ->assertInertia(fn (Assert $page) => $page
                ->component('database-server/show')
                ->where('server.name', 'Prod MySQL')
                ->where('server.host', 'db.example.com')
                ->where('server.port', 3307)
                ->where('server.username', 'dbuser')
                ->where('server.hasPassword', true)
                ->missing('server.password')
                ->where('server.ssl', true)
                ->where('server.dumpFlags', '--single-transaction')
                ->where('server.dumpFormat', null)
                ->where('server.backups.0.names', ['my_app_db'])
                ->where('server.backups.0.keep', 'the last 7 days')
                // Only completed snapshots are counted; a deletion takes them all.
                ->where('stats', ['snapshotsCount' => 2, 'snapshotsSize' => '3 KB', 'restoresCount' => 0, 'deleteSnapshotCount' => 3])
                ->where('notifications.label', 'Failure only')
                ->where('jobFilters.status', 'all')
                ->where('can', ['backup' => false, 'restore' => false, 'adminer' => false, 'update' => false, 'delete' => false])
                ->missing('connection')
                ->missing('latestJobs')
            );

        exportPageFixture($response);
    });

    test('an operator may run backups, restore, browse, edit and delete', function () {
        $server = DatabaseServer::factory()->create(['database_type' => 'postgres', 'database_names' => ['app'], 'extra_config' => ['dump_format' => 'custom']]);

        $response = $this->actingAs(serverOperator())
            ->get(route('database-servers.show', $server))
            ->assertInertia(fn (Assert $page) => $page
                ->where('server.dumpFormat', 'custom')
                ->where('can', ['backup' => true, 'restore' => true, 'adminer' => true, 'update' => true, 'delete' => true])
            );

        exportPageFixture($response, 'operator');
    });

    test('the notifications list the channels actually delivered to', function () {
        NotificationChannel::factory()->slack()->create(['name' => 'B channel']);
        NotificationChannel::factory()->email()->create(['name' => 'A channel']);
        $all = DatabaseServer::factory()->create(['notification_trigger' => 'all', 'notification_channel_selection' => 'all']);
        $off = DatabaseServer::factory()->create(['notification_trigger' => 'none']);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $all))
            ->assertInertia(fn (Assert $page) => $page
                ->where('notifications.channels.0', ['name' => 'A channel', 'type' => 'email', 'typeLabel' => 'Email'])
                ->has('notifications.channels', 2)
            );

        $this->get(route('database-servers.show', $off))
            ->assertInertia(fn (Assert $page) => $page->where('notifications.channels', []));
    });

    test('the connection is tested after the page has loaded', function () {
        $server = DatabaseServer::factory()->create();
        $this->mock(DatabaseProvider::class)->shouldReceive('testConnectionForServer')->once()
            ->withArgs(fn (DatabaseServer $tested) => $tested->is($server))
            ->andReturn(['success' => false, 'message' => 'Connection refused', 'details' => []]);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $server))
            ->assertInertia(fn (Assert $page) => $page
                ->missing('connection')
                ->loadDeferredProps('connection', fn (Assert $reload) => $reload
                    ->where('connection', ['success' => false, 'message' => 'Connection refused'])
                )
            );
    });

    test('a server behind an agent is up while its agent is', function (bool $recent, bool $success, string $message) {
        $agent = Agent::factory()->create(['last_heartbeat_at' => $recent ? now() : now()->subMinutes(5)]);
        $server = DatabaseServer::factory()->create(['agent_id' => $agent->id]);
        $this->mock(DatabaseProvider::class)->shouldNotReceive('testConnectionForServer');

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $server))
            ->assertInertia(fn (Assert $page) => $page
                ->loadDeferredProps('connection', fn (Assert $reload) => $reload
                    ->where('connection', ['success' => $success, 'message' => $message])
                )
            );
    })->with([
        'recent heartbeat' => [true, true, 'Agent online'],
        'stale heartbeat' => [false, false, 'Agent offline'],
    ]);

    test('the latest jobs are the server\'s, filtered by status', function () {
        $server = DatabaseServer::factory()->create(['name' => 'Prod']);
        $done = Snapshot::factory()->forServer($server)->create(['database_name' => 'done_db']);
        Snapshot::factory()->forServer($server)->create(['database_name' => 'failed_db', 'backup_job_id' => BackupJob::create(['status' => 'failed'])->id]);
        Restore::factory()->create(['target_server_id' => $server->id, 'snapshot_id' => $done->id, 'schema_name' => 'restored_db']);
        Snapshot::factory()->create(['database_name' => 'other_server_db']);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $server))
            ->assertInertia(fn (Assert $page) => $page
                ->loadDeferredProps('jobs', fn (Assert $reload) => $reload
                    ->where('latestJobs', fn ($jobs) => collect($jobs)->pluck('databaseName')->sort()->values()->all() === ['done_db', 'failed_db', 'restored_db'])
                    ->where('latestJobs', fn ($jobs) => collect($jobs)->every(fn (array $job) => $job['server'] === ['id' => $server->id, 'name' => 'Prod']))
                )
            );

        $this->get(route('database-servers.show', [$server, 'jobStatus' => 'failed']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('jobFilters.status', 'failed')
                ->loadDeferredProps('jobs', fn (Assert $reload) => $reload
                    ->has('latestJobs', 1)
                    ->where('latestJobs.0.databaseName', 'failed_db')
                    ->where('latestJobs.0.status', 'failed')
                )
                // Changing the status reloads the jobs alone.
                ->reloadOnly(['latestJobs', 'jobFilters'], fn (Assert $reload) => $reload
                    ->has('latestJobs', 1)
                    ->missing('server')
                    ->missing('stats')
                    ->missing('connection')
                )
            );
    });

    test('an unknown job status is rejected', function () {
        $server = DatabaseServer::factory()->create();

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', [$server, 'jobStatus' => 'exploded']))
            ->assertSessionHasErrors('jobStatus');
    });

    test('another organization\'s server is not found', function () {
        $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $server))
            ->assertNotFound();
    });
});

describe('destroy', function () {
    test('manage-database-servers allows deleting a server, back to where it started', function () {
        $server = DatabaseServer::factory()->create();
        Snapshot::factory()->forServer($server)->create();

        $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
            ->from(route('database-servers.index', ['page' => 2]))
            ->delete(route('database-servers.destroy', $server))
            ->assertRedirect(route('database-servers.index', ['page' => 2]))
            ->assertInertiaFlash('toast.type', 'success');

        expect(DatabaseServer::find($server->id))->toBeNull()
            ->and(Snapshot::count())->toBe(0);
    });

    test('a server deleted from its own page leads to the list', function () {
        $server = DatabaseServer::factory()->create();

        $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
            ->from(route('database-servers.show', $server))
            ->delete(route('database-servers.destroy', $server))
            ->assertRedirect(route('database-servers.index'));
    });

    test('keeping the files is passed on', function () {
        $server = DatabaseServer::factory()->create();
        DeleteDatabaseServerAction::shouldRun()->once()->withArgs(fn (DatabaseServer $deleted, bool $keepFiles) => $deleted->is($server) && $keepFiles);

        $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
            ->delete(route('database-servers.destroy', $server), ['keep_files' => true])
            ->assertRedirect();
    });

    test('a server whose files cannot be deleted is kept, and the page says why', function () {
        $server = DatabaseServer::factory()->create();
        DeleteDatabaseServerAction::shouldRun()->andThrow(new DatabaseServerFilesNotDeletedException($server, ['Offsite: Volume unreachable']));

        $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
            ->from(route('database-servers.show', $server))
            ->delete(route('database-servers.destroy', $server))
            ->assertRedirect(route('database-servers.show', $server))
            ->assertInertiaFlash('toast.type', 'error');
    });

    test('without manage-database-servers, deleting a server is forbidden', function () {
        $server = DatabaseServer::factory()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
            ->delete(route('database-servers.destroy', $server))
            ->assertForbidden();

        expect($server->fresh())->not->toBeNull();
    });

    test('another organization\'s server cannot be deleted', function () {
        $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
            ->delete(route('database-servers.destroy', $server))
            ->assertNotFound();

        expect(DatabaseServer::withoutGlobalScopes()->find($server->id))->not->toBeNull();
    });
});
