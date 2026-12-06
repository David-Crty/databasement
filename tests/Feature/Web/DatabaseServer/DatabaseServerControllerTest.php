<?php

use App\Actions\DatabaseServer\CreateDatabaseServerAction;
use App\Actions\DatabaseServer\DeleteDatabaseServerAction;
use App\Actions\DatabaseServer\UpdateDatabaseServerAction;
use App\Enums\Ability;
use App\Enums\DatabaseType;
use App\Exceptions\DatabaseServer\DatabaseServerFilesNotDeletedException;
use App\Facades\AppConfig;
use App\Models\Agent;
use App\Models\Backup;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\DatabaseServerSshConfig;
use App\Models\NotificationChannel;
use App\Models\Organization;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;
use App\Models\Volume;
use App\Services\Backup\Databases\DatabaseProvider;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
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

    test('a configuration lists every name it backs up, as paths for a path-based type', function () {
        $firebird = DatabaseServer::factory()->firebird()->withoutBackups()->create();
        Backup::factory()->for($firebird)->create(['database_names' => ['/data/main.fdb']]);
        $mysql = DatabaseServer::factory()->withoutBackups()->create();
        Backup::factory()->for($mysql)->selected(['0', 'prod'])->create();

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $firebird))
            ->assertInertia(fn (Assert $page) => $page
                ->where('server.backups.0.names', ['/data/main.fdb'])
                ->where('server.backups.0.namesArePaths', true)
            );

        $this->get(route('database-servers.show', $mysql))
            ->assertInertia(fn (Assert $page) => $page->where('server.backups.0.names', ['0', 'prod']));
    });

    test('a server whose password the APP_KEY cannot decrypt still opens', function () {
        $server = DatabaseServer::factory()->create();
        DB::table('database_servers')->where('id', $server->id)->update(['password' => 'not-encrypted']);

        $this->actingAs(User::factory()->create())
            ->get(route('database-servers.show', $server))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('server.hasPassword', true));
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

function serverFormManager(): User
{
    return User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create();
}

/**
 * A backup configuration card as the form sends it.
 *
 * @return array<string, mixed>
 */
function serverFormBackup(Volume $volume, array $overrides = []): array
{
    return [
        'id' => null,
        'volume_ids' => [$volume->id],
        'path' => '',
        'backup_schedule_id' => dailySchedule()->id,
        'retention_policy' => 'days',
        'retention_days' => 14,
        'gfs_keep_daily' => 7,
        'gfs_keep_weekly' => 4,
        'gfs_keep_monthly' => 12,
        'database_selection_mode' => 'all',
        'database_names' => [],
        'database_names_input' => '',
        'database_include_pattern' => '',
        'exclude_tables' => false,
        'excluded_tables' => '',
        ...$overrides,
    ];
}

/**
 * A MySQL server with one backup configuration, as the create form sends it.
 *
 * @return array<string, mixed>
 */
function serverFormPayload(array $overrides = [], ?Volume $volume = null): array
{
    $volume ??= Volume::factory()->local()->create();

    return [
        'name' => 'Prod MySQL',
        'description' => '',
        'database_type' => 'mysql',
        'host' => 'mysql.example.com',
        'port' => '3306',
        'username' => 'dbuser',
        'password' => 'secret123',
        'agent_id' => null,
        'backups_enabled' => true,
        'notification_trigger' => 'failure',
        'notification_channel_selection' => 'all',
        'notification_channel_ids' => [],
        'ssh_enabled' => false,
        'ssh_config_mode' => 'create',
        'ssh_config_id' => null,
        'ssh_host' => '',
        'ssh_port' => '22',
        'ssh_username' => '',
        'ssh_auth_type' => 'password',
        'ssh_compression' => false,
        'ssh_password' => '',
        'ssh_private_key' => '',
        'ssh_key_passphrase' => '',
        'backups' => [serverFormBackup($volume)],
        ...$overrides,
    ];
}

/**
 * @return array<string, mixed>
 */
function sshTunnelFields(array $overrides = []): array
{
    return [
        'ssh_enabled' => true,
        'ssh_config_mode' => 'create',
        'ssh_host' => 'bastion.example.com',
        'ssh_port' => '22',
        'ssh_username' => 'tunnel_user',
        'ssh_auth_type' => 'password',
        'ssh_password' => 'ssh_secret',
        ...$overrides,
    ];
}

describe('create', function () {
    test('manage-database-servers opens the form with the types and what to pick from', function () {
        Volume::factory()->local()->create(['name' => 'Local Vol']);
        Volume::factory()->s3()->create(['name' => 'S3 Vol']);
        Agent::factory()->create(['name' => 'Office Agent']);
        DatabaseServerSshConfig::factory()->create(['host' => 'bastion.example.com', 'username' => 'deploy', 'port' => 22]);
        NotificationChannel::factory()->email()->create(['name' => 'Ops Mail']);

        $response = $this->actingAs(serverFormManager())
            ->get(route('database-servers.create'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('database-server/create')
                ->has('types', count(DatabaseType::cases()))
                ->where('types.0', [
                    'value' => 'mysql',
                    'label' => 'MySQL / MariaDB',
                    'defaultPort' => 3306,
                    'defaults' => [],
                    'optionalCredentials' => false,
                    'identifiesDatabasesByPath' => false,
                    'discoversDatabases' => true,
                    'supportsExcludedTables' => true,
                    'supportsDumpFlags' => true,
                ])
                ->where('types.4.defaults', [['field' => 'auth_source', 'value' => 'admin']])
                ->where('newBackup.backup_schedule_id', dailySchedule()->id)
                ->where('volumes.0', fn ($volume) => $volume['label'] === 'Local Vol (local)' && $volume['local'] === true)
                ->where('agents.0.label', 'Office Agent')
                ->where('sshConfigs.0.label', 'deploy@bastion.example.com:22')
                ->missing('sshConfigs.0.password')
                ->where('notificationChannels.0.typeLabel', 'Email')
                ->has('datePlaceholders', 3)
            );

        exportPageFixture($response);
    });

    test('without manage-database-servers, the form and saving are forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
            ->get(route('database-servers.create'))
            ->assertForbidden();

        $this->post(route('database-servers.store'), serverFormPayload())->assertForbidden();

        expect(DatabaseServer::count())->toBe(0);
    });

    test('creates a server of each type with its backup configuration', function (array $config) {
        $volume = Volume::factory()->local()->create();
        $payload = serverFormPayload(['name' => $config['name'], 'database_type' => $config['type']], $volume);

        if ($config['type'] === 'sqlite') {
            $payload = [...$payload, 'host' => '', 'port' => '', 'username' => '', 'password' => ''];
            $payload['backups'][0]['database_names'] = $config['database_names'];
        } else {
            $payload = [...$payload, 'host' => $config['host'], 'port' => (string) $config['port']];
        }

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), $payload)
            ->assertRedirect(route('database-servers.index'))
            ->assertInertiaFlash('toast.type', 'success');

        $server = DatabaseServer::where('name', $config['name'])->firstOrFail();
        $backup = $server->backups()->with('volumes')->firstOrFail();

        expect($server->database_type->value)->toBe($config['type'])
            ->and($backup->backup_schedule_id)->toBe(dailySchedule()->id)
            ->and($backup->retention_days)->toBe(14)
            ->and($backup->volumes->pluck('id')->all())->toBe([$volume->id]);

        if ($config['type'] === 'sqlite') {
            expect($backup->database_names)->toBe(['/data/app.sqlite'])
                ->and($server->host)->toBeNull();
        } else {
            expect($server->host)->toBe($config['host'])->and($server->port)->toBe($config['port']);
        }
    })->with('database server configs');

    test('the form reaches the create action as the server, its backups, SSH tunnel and channels', function () {
        $volume = Volume::factory()->local()->create();
        $channel = NotificationChannel::factory()->email()->create();
        $payload = serverFormPayload([
            'dump_flags' => '--single-transaction',
            'notification_channel_selection' => 'selected',
            'notification_channel_ids' => [$channel->id],
            ...sshTunnelFields(),
        ], $volume);

        CreateDatabaseServerAction::shouldRun()->once()->withArgs(
            fn (Organization $organization, array $attributes, ?array $backups, ?array $sshConfig, ?array $channelIds) => $organization->is(Organization::first())
                && Arr::only($attributes, ['name', 'host', 'port', 'username', 'password', 'dump_flags']) == ['name' => 'Prod MySQL', 'host' => 'mysql.example.com', 'port' => '3306', 'username' => 'dbuser', 'password' => 'secret123', 'dump_flags' => '--single-transaction']
                && ! array_key_exists('ssh_host', $attributes) && ! array_key_exists('backups', $attributes)
                && $backups[0]['volume_ids'] === [$volume->id] && $backups[0]['database_names'] === null
                && $sshConfig === ['id' => null, 'host' => 'bastion.example.com', 'port' => 22, 'username' => 'tunnel_user', 'auth_type' => 'password', 'compression' => false, 'password' => 'ssh_secret', 'private_key' => '', 'key_passphrase' => '']
                && $channelIds === [$channel->id]
        );

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), $payload)
            ->assertRedirect(route('database-servers.index'));
    });

    test('a server may be created without scheduled backups', function () {
        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['backups_enabled' => false, 'backups' => [['volume_ids' => []]]]))
            ->assertSessionHasNoErrors();

        $server = DatabaseServer::where('name', 'Prod MySQL')->firstOrFail();
        expect($server->backups_enabled)->toBeFalse()->and($server->backups()->count())->toBe(0);
    });

    test('each retention policy is saved with its own fields', function (array $config) {
        $payload = serverFormPayload();
        $payload['backups'][0]['retention_policy'] = $config['policy'];

        foreach ($config['form_fields'] as $field => $value) {
            Arr::set($payload, $field, $value);
        }

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), $payload)
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('backups', [
            'database_server_id' => DatabaseServer::firstOrFail()->id,
            ...$config['expected_backup'],
        ]);
    })->with('retention policies');

    test('a backup configuration is checked against the type and its own fields', function (array $backup, string $error) {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['backups' => [serverFormBackup($volume, $backup)]], $volume))
            ->assertSessionHasErrors($error);

        expect(DatabaseServer::count())->toBe(0);
    })->with([
        'GFS without any tier' => [['retention_policy' => 'gfs', 'gfs_keep_daily' => null, 'gfs_keep_weekly' => null, 'gfs_keep_monthly' => null], 'backups.0.gfs_keep_daily'],
        'selected without databases' => [['database_selection_mode' => 'selected', 'database_names' => []], 'backups.0.database_names'],
        'pattern that is not a regex' => [['database_selection_mode' => 'pattern', 'database_include_pattern' => '(unclosed'], 'backups.0.database_include_pattern'],
        'no schedule' => [['backup_schedule_id' => ''], 'backups.0.backup_schedule_id'],
        'no volume' => [['volume_ids' => []], 'backups.0.volume_ids'],
    ]);

    test('the pattern error says the pattern is not a regular expression', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['backups' => [serverFormBackup($volume, ['database_selection_mode' => 'pattern', 'database_include_pattern' => '(unclosed'])]], $volume))
            ->assertSessionHasErrors(['backups.0.database_include_pattern' => 'The pattern is not a valid regular expression.']);
    });

    test('the type\'s own settings are kept in its extra config', function (array $fields, string $key, mixed $expected) {
        $payload = serverFormPayload($fields);

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), $payload)
            ->assertSessionHasNoErrors();

        expect(DatabaseServer::firstOrFail()->getExtraConfig($key))->toBe($expected);
    })->with([
        'dump flags' => [['dump_flags' => '--no-tablespaces --column-statistics=0'], 'dump_flags', '--no-tablespaces --column-statistics=0'],
        'MySQL SSL' => [['ssl_enabled' => true], 'ssl_enabled', true],
        'Redis TLS' => [['database_type' => 'redis', 'port' => '6379', 'username' => '', 'password' => '', 'ssl_enabled' => true], 'ssl_enabled', true],
        'MongoDB SRV' => [['database_type' => 'mongodb', 'port' => '', 'srv_enabled' => true, 'connection_options' => 'tls=true&replicaSet=rs0'], 'connection_options', 'tls=true&replicaSet=rs0'],
        'PostgreSQL connection database' => [['database_type' => 'postgres', 'port' => '5432', 'connection_database' => 'app_db'], 'connection_database', 'app_db'],
    ]);

    test('excluded tables are saved as a list, and only plain identifiers are accepted', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['backups' => [serverFormBackup($volume, ['exclude_tables' => true, 'excluded_tables' => 'logs; DROP TABLE users'])]], $volume))
            ->assertSessionHasErrors('backups.0.excluded_tables');

        $this->post(route('database-servers.store'), serverFormPayload(['backups' => [serverFormBackup($volume, ['exclude_tables' => true, 'excluded_tables' => "web_api_log, web_service_log\naudit_log"])]], $volume))
            ->assertSessionHasNoErrors();

        expect(DatabaseServer::firstOrFail()->backups()->first()->excluded_tables)->toBe(['web_api_log', 'web_service_log', 'audit_log']);
    });

    test('a path-based type needs a path on each backup configuration', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['database_type' => 'sqlite', 'backups' => [serverFormBackup($volume, ['database_names' => ['  ', ''], 'database_selection_mode' => 'all'])]], $volume))
            ->assertSessionHasErrors('backups.0.database_names');
    });

    test('an agent-backed server cannot store on a local volume', function () {
        $agent = Agent::factory()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['agent_id' => $agent->id]))
            ->assertSessionHasErrors(['backups.0.volume_ids.0' => 'Local volumes cannot be used with remote agents.']);
    });

    test('several backup configurations are created', function () {
        $daily = Volume::factory()->local()->create();
        $weekly = Volume::factory()->local()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['backups' => [
                serverFormBackup($daily, ['database_selection_mode' => 'selected', 'database_names' => ['critical_db']]),
                serverFormBackup($weekly, ['backup_schedule_id' => weeklySchedule()->id, 'retention_policy' => 'gfs']),
            ]]))
            ->assertSessionHasNoErrors();

        $backups = DatabaseServer::firstOrFail()->backups()->with('volumes')->get();
        expect($backups)->toHaveCount(2)
            ->and($backups->firstWhere('backup_schedule_id', dailySchedule()->id)->database_names)->toBe(['critical_db'])
            ->and($backups->firstWhere('backup_schedule_id', weeklySchedule()->id)->gfs_keep_monthly)->toBe(12);
    });

    test('the SSH tunnel is created with the server', function (array $ssh, array $expected) {
        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(sshTunnelFields($ssh)))
            ->assertSessionHasNoErrors();

        expect(DatabaseServer::firstOrFail()->sshConfig->only(array_keys($expected)))->toBe($expected);
    })->with([
        'password' => [[], ['host' => 'bastion.example.com', 'username' => 'tunnel_user', 'auth_type' => 'password', 'password' => 'ssh_secret', 'compression' => false]],
        'key' => [['ssh_auth_type' => 'key', 'ssh_port' => '2222', 'ssh_private_key' => 'PRIVATE', 'ssh_key_passphrase' => 'pass'], ['port' => 2222, 'auth_type' => 'key', 'private_key' => 'PRIVATE', 'key_passphrase' => 'pass']],
        'compression' => [['ssh_compression' => true], ['compression' => true]],
    ]);

    test('a saved SSH configuration can be reused', function () {
        $config = DatabaseServerSshConfig::factory()->create(['host' => 'shared-bastion.example.com']);

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(sshTunnelFields(['ssh_config_mode' => 'existing', 'ssh_config_id' => $config->id, 'ssh_host' => $config->host, 'ssh_username' => $config->username, 'ssh_password' => ''])))
            ->assertSessionHasNoErrors();

        expect(DatabaseServer::firstOrFail()->ssh_config_id)->toBe($config->id);
    });

    test('a SQLite server reads its files over SFTP', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload([
                'database_type' => 'sqlite',
                'backups' => [serverFormBackup($volume, ['database_names' => ['/data/remote.sqlite']])],
                ...sshTunnelFields(['ssh_host' => 'remote.example.com']),
            ], $volume))
            ->assertSessionHasNoErrors();

        $server = DatabaseServer::firstOrFail();
        expect($server->requiresSftpTransfer())->toBeTrue()->and($server->requiresSshTunnel())->toBeFalse();
    });

    test('the SSH fields are required once the tunnel is on', function () {
        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(sshTunnelFields(['ssh_config_mode' => 'existing', 'ssh_host' => '', 'ssh_password' => ''])))
            ->assertSessionHasErrors(['ssh_host', 'ssh_password']);
    });

    test('ids of another organization are not accepted', function () {
        $foreign = Organization::factory()->create();
        $agent = Agent::factory()->create(['organization_id' => $foreign->id]);
        $volume = Volume::factory()->s3()->create(['organization_id' => $foreign->id]);
        $sshConfig = DatabaseServerSshConfig::factory()->create(['organization_id' => $foreign->id]);
        $manager = serverFormManager();

        $this->actingAs($manager)
            ->post(route('database-servers.store'), serverFormPayload(['agent_id' => $agent->id], $volume))
            ->assertSessionHasErrors(['agent_id', 'backups.0.volume_ids.0']);

        $this->post(route('database-servers.store'), serverFormPayload(sshTunnelFields(['ssh_config_mode' => 'existing', 'ssh_config_id' => $sshConfig->id])))
            ->assertNotFound();
    });

    test('backup configurations keyed by anything but their position are rejected', function () {
        $foreignVolume = Volume::factory()->s3()->create(['organization_id' => Organization::factory()->create()->id]);
        $payload = serverFormPayload();
        $payload['backups'] = ['0' => $payload['backups'][0], 'x' => serverFormBackup($foreignVolume)];

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), $payload)
            ->assertSessionHasErrors('backups');

        expect(DatabaseServer::count())->toBe(0);
    });

    test('channels are required when the server notifies specific ones', function (string $trigger) {
        NotificationChannel::factory()->email()->create();

        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['notification_trigger' => $trigger, 'notification_channel_selection' => 'selected']))
            ->assertSessionHasErrors('notification_channel_ids');
    })->with(['all', 'success', 'failure']);

    test('no channel is needed when notifications are off', function () {
        $this->actingAs(serverFormManager())
            ->post(route('database-servers.store'), serverFormPayload(['notification_trigger' => 'none', 'notification_channel_selection' => 'selected']))
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('database-servers.index'));
    });

    test('the demo user can open the form but saving only shows the demo notice', function () {
        config(['app.demo_mode' => true]);
        $demo = User::factory()->create(['email' => User::DEMO_EMAIL]);

        $this->actingAs($demo)->get(route('database-servers.create'))->assertOk();

        $this->from(route('database-servers.create'))
            ->post(route('database-servers.store'), serverFormPayload())
            ->assertRedirect(route('database-servers.create'))
            ->assertSessionHas('demo_notice')
            ->assertInertiaFlash('toast.type', 'warning');

        expect(DatabaseServer::count())->toBe(0);
    });
});

describe('edit', function () {
    test('the form starts from the server, without its secrets', function () {
        $channel = NotificationChannel::factory()->email()->create();
        $server = DatabaseServer::factory()->withSshTunnel()->create([
            'name' => 'Prod PG',
            'database_type' => 'postgres',
            'host' => 'pg.example.com',
            'port' => 5432,
            'username' => 'admin',
            'password' => 'stored-secret',
            'description' => null,
            'extra_config' => ['connection_database' => 'app_db', 'dump_flags' => '--verbose'],
            'notification_channel_selection' => 'selected',
        ]);
        $server->notificationChannels()->sync([$channel->id]);
        $server->backups()->first()->update(['excluded_tables' => ['audit_log', 'web_api_log'], 'database_selection_mode' => 'selected', 'database_names' => ['app_db']]);

        $response = $this->actingAs(serverFormManager())
            ->get(route('database-servers.edit', $server))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('database-server/edit')
                ->where('server.id', $server->id)
                ->where('server.values.name', 'Prod PG')
                ->where('server.values.port', '5432')
                ->where('server.values.connection_database', 'app_db')
                ->where('server.values.dump_flags', '--verbose')
                ->where('server.values.notification_channel_ids', [$channel->id])
                ->where('server.values.ssh_enabled', true)
                ->where('server.values.ssh_config_mode', 'existing')
                ->where('server.values.ssh_host', 'bastion.example.com')
                ->where('server.values.backups.0.exclude_tables', true)
                ->where('server.values.backups.0.excluded_tables', 'audit_log, web_api_log')
                ->where('server.values.backups.0.database_names_input', 'app_db')
                ->missing('server.values.password')
                ->missing('server.values.ssh_password')
                ->where('returnUrl', route('database-servers.index'))
            );

        exportPageFixture($response);
    });

    test('a SQLite server without backup configurations starts with an empty path row', function () {
        $server = DatabaseServer::factory()->sqlite()->withoutBackups()->create(['name' => 'Local SQLite']);

        $response = $this->actingAs(serverFormManager())
            ->get(route('database-servers.edit', $server))
            ->assertInertia(fn (Assert $page) => $page
                ->where('server.values.database_type', 'sqlite')
                ->has('server.values.backups', 1)
                ->where('server.values.backups.0.database_names', [''])
            );

        exportPageFixture($response, 'sqlite');
    });

    test('the form holds every backup configuration of the server', function () {
        $server = DatabaseServer::factory()->withBackups(2)->create();
        $ids = $server->backups()->pluck('id')->all();

        $this->actingAs(serverFormManager())
            ->get(route('database-servers.edit', $server))
            ->assertInertia(fn (Assert $page) => $page
                ->has('server.values.backups', 2)
                ->where('server.values.backups.0.id', $ids[0])
                ->where('server.values.backups.1.id', $ids[1])
            );
    });

    test('without manage-database-servers, editing is forbidden', function () {
        $server = DatabaseServer::factory()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
            ->get(route('database-servers.edit', $server))
            ->assertForbidden();

        $this->put(route('database-servers.update', $server), serverFormPayload())->assertForbidden();
    });

    test('another organization\'s server is not found', function () {
        $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(serverFormManager())->get(route('database-servers.edit', $server))->assertNotFound();
        $this->put(route('database-servers.update', $server), serverFormPayload())->assertNotFound();
    });

    test('updates a server of each type', function (array $config) {
        $volume = Volume::factory()->local()->create();
        $server = $config['type'] === 'sqlite'
            ? DatabaseServer::factory()->sqlite()->create()
            : DatabaseServer::factory()->create(['database_type' => $config['type']]);
        $backup = $server->backups()->firstOrFail();

        $payload = serverFormPayload(['name' => "Updated {$config['name']}", 'database_type' => $config['type'], 'host' => "{$config['type']}2.example.com", 'port' => '1234'], $volume);
        $payload['backups'][0]['id'] = $backup->id;

        if ($config['type'] === 'sqlite') {
            $payload['backups'][0]['database_names'] = ['/data/new-app.sqlite'];
        }

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), $payload)
            ->assertRedirect(route('database-servers.index'));

        $server->refresh();
        expect($server->name)->toBe("Updated {$config['name']}")
            ->and($server->backups()->pluck('id')->all())->toBe([$backup->id]);

        if ($config['type'] === 'sqlite') {
            expect($server->backups()->first()->database_names)->toBe(['/data/new-app.sqlite']);
        } else {
            expect($server->host)->toBe("{$config['type']}2.example.com");
        }
    })->with('database server configs');

    test('the form reaches the update action, a blank password included', function () {
        $server = DatabaseServer::factory()->create();

        UpdateDatabaseServerAction::shouldRun()->once()->withArgs(
            fn (DatabaseServer $updated, array $attributes, ?array $backups, ?array $sshConfig, ?array $channelIds) => $updated->is($server)
                && array_key_exists('password', $attributes) && $attributes['password'] === null
                && $attributes['ssh_config_id'] === null
                && count($backups) === 1 && $sshConfig === null && $channelIds === []
        );

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(['password' => '']));
    });

    test('saving goes back to the page the user came from', function () {
        $server = DatabaseServer::factory()->create();
        $showUrl = route('database-servers.show', $server);

        $this->actingAs(serverFormManager())
            ->from($showUrl)
            ->get(route('database-servers.edit', $server))
            ->assertInertia(fn (Assert $page) => $page->where('returnUrl', $showUrl));

        $this->put(route('database-servers.update', $server), serverFormPayload(['return_url' => $showUrl]))
            ->assertRedirect($showUrl);
    });

    test('an unsafe return URL leads to the list', function (Closure $url) {
        $server = DatabaseServer::factory()->create();

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(['return_url' => $url($server)]))
            ->assertRedirect(route('database-servers.index'));
    })->with([
        'external host' => [fn () => 'https://evil.com/steal-tokens'],
        'the form itself' => [fn (DatabaseServer $server) => route('database-servers.edit', $server).'?tab=backups'],
    ]);

    test('turning backups off keeps the configurations snapshots depend on', function () {
        $server = DatabaseServer::factory()->create();
        $backup = $server->backups()->firstOrFail();
        Snapshot::factory()->forServer($server)->create();

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(['backups_enabled' => false]))
            ->assertSessionHasNoErrors();

        expect($server->fresh()->backups_enabled)->toBeFalse()
            ->and(Backup::find($backup->id))->not->toBeNull();
    });

    test('a removed card deletes its configuration but keeps its snapshots', function () {
        $server = DatabaseServer::factory()->withBackups(2)->create();
        [$kept, $removed] = $server->backups()->with('volumes')->get()->all();
        $snapshot = Snapshot::factory()->forServer($server)->create(['backup_id' => $removed->id]);

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(['backups' => [serverFormBackup($kept->volumes->first(), ['id' => $kept->id])]]))
            ->assertSessionHasNoErrors();

        expect(Backup::find($removed->id))->toBeNull()
            ->and($snapshot->fresh()->backup_id)->toBeNull();
    });

    test('turning excluded tables off clears them', function () {
        $server = DatabaseServer::factory()->create(['database_type' => 'mysql']);
        $backup = $server->backups()->with('volumes')->firstOrFail();
        $backup->update(['excluded_tables' => ['audit_log']]);

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(['backups' => [serverFormBackup($backup->volumes->first(), ['id' => $backup->id, 'exclude_tables' => false, 'excluded_tables' => 'audit_log'])]]))
            ->assertSessionHasNoErrors();

        expect($backup->fresh()->excluded_tables)->toBeNull();
    });

    test('the selected notification channels are linked', function () {
        $server = DatabaseServer::factory()->create();
        $channels = NotificationChannel::factory()->email()->count(2)->create();

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(['notification_channel_selection' => 'selected', 'notification_channel_ids' => $channels->pluck('id')->all()]))
            ->assertSessionHasNoErrors();

        expect($server->notificationChannels()->pluck('notification_channels.id')->sort()->values()->all())
            ->toBe($channels->pluck('id')->sort()->values()->all());
    });

    test('the SSH tunnel keeps its stored secrets when left blank', function () {
        $server = DatabaseServer::factory()->withSshTunnel()->create();
        $config = $server->fresh()->sshConfig;

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(sshTunnelFields(['ssh_config_mode' => 'existing', 'ssh_config_id' => $config->id, 'ssh_password' => '', 'ssh_username' => $config->username])))
            ->assertSessionHasNoErrors();

        expect($server->fresh()->ssh_config_id)->toBe($config->id)
            ->and($config->fresh()->password)->toBe('ssh_password');
    });

    test('switching the SSH authentication to a key needs the key and drops the password', function () {
        $server = DatabaseServer::factory()->withSshTunnel()->create();
        $config = $server->fresh()->sshConfig;
        $fields = sshTunnelFields(['ssh_config_mode' => 'existing', 'ssh_config_id' => $config->id, 'ssh_auth_type' => 'key', 'ssh_password' => '']);

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload($fields))
            ->assertSessionHasErrors(['ssh_private_key' => 'The ssh private key field is required.']);

        $this->put(route('database-servers.update', $server), serverFormPayload([...$fields, 'ssh_private_key' => '-----BEGIN OPENSSH PRIVATE KEY-----']))
            ->assertSessionHasNoErrors();

        expect($config->fresh())->auth_type->toBe('key')->password->toBeNull();
    });

    test('"Create new" saves a new SSH configuration and leaves the shared one alone', function () {
        $server = DatabaseServer::factory()->withSshTunnel()->create();
        $shared = $server->fresh()->sshConfig;

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload(sshTunnelFields(['ssh_host' => 'other-bastion.example.com', 'ssh_password' => ''])))
            ->assertSessionHasErrors('ssh_password');

        $this->put(route('database-servers.update', $server), serverFormPayload(sshTunnelFields(['ssh_host' => 'other-bastion.example.com'])))
            ->assertSessionHasNoErrors();

        expect($server->fresh()->sshConfig)->id->not->toBe($shared->id)->host->toBe('other-bastion.example.com')
            ->and($shared->fresh()->host)->toBe('bastion.example.com');
    });

    test('turning the SSH tunnel off unlinks it', function () {
        $server = DatabaseServer::factory()->withSshTunnel()->create();

        $this->actingAs(serverFormManager())
            ->put(route('database-servers.update', $server), serverFormPayload())
            ->assertSessionHasNoErrors();

        expect($server->fresh()->ssh_config_id)->toBeNull();
    });

    test('the demo user saving an edit only gets the demo notice', function () {
        config(['app.demo_mode' => true]);
        $server = DatabaseServer::factory()->create(['name' => 'Original']);

        $this->actingAs(User::factory()->create(['email' => User::DEMO_EMAIL]))
            ->get(route('database-servers.edit', $server))
            ->assertOk();

        $this->put(route('database-servers.update', $server), serverFormPayload(['name' => 'Changed']))
            ->assertSessionHas('demo_notice');

        expect($server->fresh()->name)->toBe('Original');
    });
});

test('a PostgreSQL connection database round-trips through the form', function () {
    $this->actingAs(serverFormManager())
        ->post(route('database-servers.store'), serverFormPayload(['database_type' => 'postgres', 'port' => '5432', 'connection_database' => 'app_db']))
        ->assertSessionHasNoErrors();

    $server = DatabaseServer::firstOrFail();
    expect(DatabaseProvider::connectionDatabase($server->extra_config))->toBe('app_db');

    $this->get(route('database-servers.edit', $server))
        ->assertInertia(fn (Assert $page) => $page->where('server.values.connection_database', 'app_db'));
});
