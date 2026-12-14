<?php

use App\Enums\VolumeType;
use App\Facades\AppConfig;
use App\Support\FilesystemSupport;
use Illuminate\Support\Facades\ParallelTesting;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind a different classes or traits.
|
*/

pest()->extend(Tests\TestCase::class)
    ->use(Illuminate\Foundation\Testing\RefreshDatabase::class)
    ->beforeEach(function () {
        $this->withoutVite();
        dailySchedule();
        setupOrgContext();
    })
    ->in('Feature');

pest()->extend(Tests\TestCase::class)
    ->use(Illuminate\Foundation\Testing\RefreshDatabase::class)
    ->beforeEach(function () {
        $this->withoutVite();
        dailySchedule();
        setupOrgContext();
    })
    ->group('integration')
    ->in('Integration');

/*
|--------------------------------------------------------------------------
| Global Cleanup
|--------------------------------------------------------------------------
|
| Clean up the backup working directory and this worker's temp directories
| (see tempTestPath()) after each test. Parallel workers share /tmp.
|
*/

afterEach(function () {
    // Clean up backup working directory (preserves the directory itself)
    $workingDirectory = AppConfig::get('backup.working_directory');
    if ($workingDirectory && is_dir($workingDirectory)) {
        FilesystemSupport::cleanupDirectory($workingDirectory, preserve: true);
    }

    foreach (['volume-test', 'backup-task-test', 'restore-task-test', 'sqlite-db-test'] as $prefix) {
        foreach (glob(sys_get_temp_dir()."/{$prefix}-".parallelToken().'-*', GLOB_ONLYDIR) ?: [] as $directory) {
            FilesystemSupport::cleanupDirectory($directory);
        }
    }
});

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

/**
 * Create the main organization and set it as the current org context.
 * This ensures OrganizationScope and CurrentOrganization work in tests.
 */
function setupOrgContext(): \App\Models\Organization
{
    $org = \App\Models\Organization::firstOrCreate(
        ['is_default' => true],
        ['name' => 'Default'],
    );

    // The global built-in Bouncer roles (and their abilities) are seeded by
    // migration, so they already exist here for ability checks to resolve.

    $currentOrg = app(\App\Services\CurrentOrganization::class);
    $currentOrg->set($org);

    // Component/unit tests don't run the ScopeBouncer middleware, so set the
    // scope here. Disable caching for deterministic checks; the dedicated
    // "takes effect without redeploy" test re-enables it to verify refresh().
    \Silber\Bouncer\BouncerFacade::dontCache();
    \App\Support\BouncerScope::apply($org->id);

    return $org;
}

/**
 * Add a user to an organization with the given role, assigned as a scoped
 * Bouncer role (replaces the old organization_user.role pivot in test setup).
 */
function attachUserToOrg(
    \App\Models\User $user,
    \App\Models\Organization $org,
    string $role = 'member',
): void {
    if (! $user->organizations()->where('organization_id', $org->id)->exists()) {
        $user->organizations()->attach($org->id);
    }

    \App\Actions\Role\AssignRoleToUserAction::run($user, $role, $org);
}

function dailySchedule(): \App\Models\BackupSchedule
{
    return \App\Models\BackupSchedule::firstOrCreate(
        ['name' => 'Daily'],
        ['expression' => '0 2 * * *'],
    );
}

function weeklySchedule(): \App\Models\BackupSchedule
{
    return \App\Models\BackupSchedule::firstOrCreate(
        ['name' => 'Weekly'],
        ['expression' => '0 3 * * 0'],
    );
}

/**
 * Create a DatabaseServer with its associated Backup and Volume via factory.
 *
 * @param  array<string, mixed>  $attributes
 */
function createDatabaseServer(array $attributes = []): \App\Models\DatabaseServer
{
    return \App\Models\DatabaseServer::factory()
        ->create($attributes)
        ->load('backups.volumes');
}

/**
 * Create a DatabaseServer in an organization the acting user is not a member of.
 * Returned with its organization so callers can put related records there too.
 *
 * @return array{0: \App\Models\Organization, 1: \App\Models\DatabaseServer}
 */
function foreignServer(string $databaseType = 'mysql'): array
{
    $org = \App\Models\Organization::factory()->create();

    return [$org, \App\Models\DatabaseServer::factory()->create([
        'organization_id' => $org->id,
        'database_type' => $databaseType,
    ])];
}

/**
 * A complete, restorable snapshot owned by an organization the actor is not in.
 */
function foreignSnapshot(string $databaseType = 'mysql'): \App\Models\Snapshot
{
    [$org, $server] = foreignServer($databaseType);

    return \App\Models\Snapshot::factory()
        ->forServer($server)
        ->onVolumes(\App\Models\Volume::factory()->create(['organization_id' => $org->id]))
        ->create();
}

/**
 * The pending snapshot (and its job) of a manual run of the server's first
 * backup configuration, created the way the app creates it.
 */
function pendingSnapshot(\App\Models\DatabaseServer $server, ?int $triggeredByUserId = null): \App\Models\Snapshot
{
    return app(\App\Services\Backup\BackupJobFactory::class)
        ->createSnapshots($server->backups->first(), 'manual', $triggeredByUserId)[0];
}

/**
 * A completed restore owned by an organization the actor is not a member of.
 */
function foreignRestore(): \App\Models\Restore
{
    $snapshot = foreignSnapshot();

    return \App\Models\Restore::factory()->create([
        'snapshot_id' => $snapshot->id,
        'target_server_id' => $snapshot->database_server_id,
        'schema_name' => 'victim_confidential_schema',
    ]);
}

/**
 * Create a restore of a MySQL snapshot onto a server behind $agent and
 * dispatch it, returning the restore and the agent job it produced.
 *
 * @return array{restore: \App\Models\Restore, agentJob: \App\Models\AgentJob}
 */
function dispatchAgentRestore(\App\Models\Agent $agent, \App\Models\Volume ...$volumes): array
{
    $target = \App\Models\DatabaseServer::factory()->create(['database_type' => 'mysql', 'agent_id' => $agent->id]);
    $source = \App\Models\DatabaseServer::factory()->create(['database_type' => 'mysql']);
    $snapshot = \App\Models\Snapshot::factory()->forServer($source)
        ->onVolumes(...($volumes ?: [\App\Models\Volume::factory()->s3()->create()]))
        ->create();

    $restore = app(\App\Services\Backup\BackupJobFactory::class)->createRestore($snapshot, $target, 'restored_db');
    \App\Actions\Restore\DispatchRestoreAction::run($restore);

    return ['restore' => $restore, 'agentJob' => \App\Models\AgentJob::where('restore_id', $restore->id)->sole()];
}

/**
 * Claim $agentJob for $agent and return a token the agent can call the API with.
 */
function claimAsAgent(\App\Models\Agent $agent, \App\Models\AgentJob $agentJob): string
{
    $agentJob->claim($agent);

    return $agent->createToken('agent')->plainTextToken;
}

/**
 * Create a matching source + target DatabaseServer pair of the same type.
 *
 * @return array{0: \App\Models\DatabaseServer, 1: \App\Models\DatabaseServer}
 */
function createRestoreServerPair(string $type = 'mysql'): array
{
    return [
        \App\Models\DatabaseServer::factory()->create(['database_type' => $type, 'database_names' => ['app']]),
        \App\Models\DatabaseServer::factory()->create(['database_type' => $type, 'database_names' => ['target']]),
    ];
}

/**
 * Create a ScheduledRestore with sensible MySQL defaults.
 *
 * Pass 'source' and/or 'target' DatabaseServer models to reuse existing
 * servers; all other keys are forwarded to the factory.
 *
 * @param  array<string, mixed>  $attrs
 */
function createScheduledRestore(array $attrs = []): \App\Models\ScheduledRestore
{
    $source = $attrs['source'] ?? \App\Models\DatabaseServer::factory()->create(['database_type' => 'mysql', 'database_names' => ['app']]);
    $target = $attrs['target'] ?? \App\Models\DatabaseServer::factory()->create(['database_type' => 'mysql', 'database_names' => ['target']]);

    return \App\Models\ScheduledRestore::factory()->create(array_merge([
        'source_server_id' => $source->id,
        'target_server_id' => $target->id,
        'source_database_name' => 'app',
        'schema_name' => 'restored_db',
    ], array_diff_key($attrs, ['source' => null, 'target' => null])));
}

/**
 * Point the app's own connection at $server, as when databasement backs up
 * the MySQL server it runs on.
 */
function makeAppDatabaseServer(\App\Models\DatabaseServer $server, string $database): void
{
    $connection = config('database.default');

    config([
        "database.connections.{$connection}.driver" => 'mysql',
        "database.connections.{$connection}.host" => $server->host,
        "database.connections.{$connection}.port" => $server->port,
        "database.connections.{$connection}.database" => $database,
    ]);
}

/*
|--------------------------------------------------------------------------
| Datasets
|--------------------------------------------------------------------------
|
| Shared datasets that can be reused across multiple test files.
|
*/

dataset('database types', ['mysql', 'postgres', 'sqlite', 'redis', 'mongodb']);

/**
 * Each volume type with a valid config and a change to make to it.
 */
dataset('volume types', [
    'local' => [VolumeType::LOCAL, ['path' => '/var/backups'], ['path' => '/new/path']],
    's3' => [VolumeType::S3, ['bucket' => 'my-backup-bucket', 'prefix' => 'backups/', 'region' => 'eu-west-1', 'access_key_id' => 'key-id', 'secret_access_key' => 'secret'], ['bucket' => 'new-bucket']],
    'sftp' => [VolumeType::SFTP, ['host' => 'sftp.example.com', 'port' => 22, 'username' => 'backup-user', 'password' => 'secret-password', 'root' => '/backups', 'timeout' => 10], ['root' => '/new-backups']],
    'ftp' => [VolumeType::FTP, ['host' => 'ftp.example.com', 'port' => 21, 'username' => 'ftp-user', 'password' => 'ftp-password', 'root' => '/backups', 'ssl' => true, 'passive' => true, 'timeout' => 90], ['root' => '/new-backups']],
    'smb' => [VolumeType::SMB, ['host' => 'fileserver.example.com', 'share' => 'backups', 'username' => 'smb-user', 'password' => 'smb-password', 'domain' => 'WORKGROUP', 'root' => '/databasement'], ['share' => 'new-share']],
    'azure' => [VolumeType::AZURE, ['account_name' => 'mystorageaccount', 'account_key' => 'fake-key', 'container' => 'backups', 'prefix' => 'production/', 'endpoint_suffix' => 'core.windows.net', 'endpoint' => 'https://gateway.example.com/mystorageaccount'], ['container' => 'new-container']],
    'gdrive' => [VolumeType::GDRIVE, ['client_id' => 'client.apps.googleusercontent.com', 'client_secret' => 'fake-secret', 'refresh_token' => 'fake-token', 'folder_id' => 'folder-1'], ['folder_id' => 'new-folder-id']],
]);

dataset('database server configs', [
    'mysql' => [[
        'type' => 'mysql',
        'name' => 'MySQL Server',
        'host' => 'mysql.example.com',
        'port' => 3306,
    ]],
    'postgres' => [[
        'type' => 'postgres',
        'name' => 'PostgreSQL Server',
        'host' => 'postgres.example.com',
        'port' => 5432,
    ]],
    'sqlite' => [[
        'type' => 'sqlite',
        'name' => 'SQLite Database',
        'database_names' => ['/data/app.sqlite'],
    ]],
    'redis' => [[
        'type' => 'redis',
        'name' => 'Redis Server',
        'host' => 'redis.example.com',
        'port' => 6379,
    ]],
    'mongodb' => [[
        'type' => 'mongodb',
        'name' => 'MongoDB Server',
        'host' => 'mongodb.example.com',
        'port' => 27017,
    ]],
]);

dataset('retention policies', [
    'days' => [[
        'policy' => 'days',
        'form_fields' => ['backups.0.retention_days' => 30],
        'expected_backup' => [
            'retention_policy' => 'days',
            'retention_days' => 30,
            'gfs_keep_daily' => null,
            'gfs_keep_weekly' => null,
            'gfs_keep_monthly' => null,
        ],
    ]],
    'gfs' => [[
        'policy' => 'gfs',
        'form_fields' => [
            'backups.0.gfs_keep_daily' => 7,
            'backups.0.gfs_keep_weekly' => 4,
            'backups.0.gfs_keep_monthly' => 12,
        ],
        'expected_backup' => [
            'retention_policy' => 'gfs',
            'retention_days' => null,
            'gfs_keep_daily' => 7,
            'gfs_keep_weekly' => 4,
            'gfs_keep_monthly' => 12,
        ],
    ]],
    'forever' => [[
        'policy' => 'forever',
        'form_fields' => [],
        'expected_backup' => [
            'retention_policy' => 'forever',
            'retention_days' => null,
            'gfs_keep_daily' => null,
            'gfs_keep_weekly' => null,
            'gfs_keep_monthly' => null,
        ],
    ]],
]);

/**
 * A user who signs in through an OAuth provider and has no password.
 *
 * @param  array<string, mixed>  $attributes
 */
function oauthUser(array $attributes = []): \App\Models\User
{
    $user = \App\Models\User::factory()->create(['password' => null, ...$attributes]);
    \App\Models\OAuthIdentity::create([
        'user_id' => $user->id,
        'provider' => 'github',
        'provider_user_id' => 'gh-123',
        'email' => $user->email,
    ]);

    return $user;
}

/**
 * Export the props of an Inertia page response as a typed fixture for the
 * React test of that page (`tests/js/fixtures/<component>/<variant>.ts`).
 *
 * Only writes when EXPORT_PAGE_FIXTURES is set (`make fixtures`). The page
 * props are typed as the page's exported `Props` and the shared props as
 * `SharedProps`: an object literal is checked for excess properties and
 * literal unions, so `tsc` fails when PHP and TypeScript disagree on a prop.
 *
 * With `$withDeferred`, the page's own deferred props are loaded (as the
 * client does after the first paint) and exported with the others.
 */
function exportPageFixture(\Illuminate\Testing\TestResponse $response, string $variant = 'default', bool $withDeferred = false): \Illuminate\Testing\TestResponse
{
    if (! getenv('EXPORT_PAGE_FIXTURES')) {
        return $response;
    }

    $page = json_decode(json_encode($response->viewData('page')), true);
    $sharedKeys = $page['sharedProps'] ?? [];
    $deferred = collect($page['deferredProps'] ?? [])->flatten()->diff($sharedKeys)->values();

    if ($withDeferred && $deferred->isNotEmpty()) {
        $reload = (new \Inertia\Testing\ReloadRequest($page['url'], $page['component'], $page['version'], $deferred->implode(',')))();
        $page['props'] = [...$page['props'], ...collect(json_decode(json_encode($reload->viewData('page')), true)['props'])->only($deferred)->all()];
    }

    $props = collect($page['props'])->except([...$sharedKeys, 'errors'])->all();
    $shared = collect($page['props'])->only($sharedKeys)->except('errors')->all();

    $json = fn (array $value): string => json_encode(
        $value === [] ? new stdClass : $value,
        JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR,
    );

    $component = $page['component'];
    $path = base_path("tests/js/fixtures/{$component}/{$variant}.ts");

    if (! is_dir(dirname($path))) {
        mkdir(dirname($path), 0777, true);
    }

    file_put_contents($path, <<<TS
        // Generated by exportPageFixture() from {$component} ({$variant}). Run `make fixtures`.
        import type { Props } from '@/pages/{$component}';
        import type { SharedProps } from '@/types';

        export const props: Props = {$json($props)};

        export const shared: SharedProps = {$json($shared)};

        TS);

    return $response;
}

function parallelToken(): string
{
    return (string) (ParallelTesting::token() ?: 0);
}

/**
 * A fresh path in /tmp that the cleanup above removes after the test, and that
 * no other parallel worker's cleanup touches.
 */
function tempTestPath(string $prefix): string
{
    return sys_get_temp_dir()."/{$prefix}-".parallelToken().'-'.uniqid('', true);
}
