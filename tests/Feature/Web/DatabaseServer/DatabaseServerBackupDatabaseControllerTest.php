<?php

use App\Enums\Ability;
use App\Enums\DatabaseSelectionMode;
use App\Models\Agent;
use App\Models\Backup;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Snapshot;
use App\Models\User;
use App\Queries\BackupDatabaseOptionsQuery;
use App\Services\Backup\Databases\DatabaseProvider;

function listBackupDatabases(DatabaseServer $server, ?User $user = null): \Illuminate\Testing\TestResponse
{
    return test()->actingAs($user ?? User::factory()->withAbilities([Ability::RunBackups->value])->create())
        ->getJson(route('database-servers.backup-databases.index', $server));
}

test('run-backups allows listing what each configuration can back up now', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    $backup = Backup::factory()->for($server)->selected(['app', 'users', 'orders'])->create();

    listBackupDatabases($server)
        ->assertOk()
        ->assertJsonPath('configurations.0.id', $backup->id)
        ->assertJsonPath('configurations.0.label', $backup->fresh()->getDisplayLabel())
        ->assertJsonPath('configurations.0.source', BackupDatabaseOptionsQuery::SOURCE_CONFIGURED)
        ->assertJsonPath('configurations.0.databases', ['app', 'users', 'orders'])
        ->assertJsonPath('configurations.0.problem', null);
});

test('without run-backups, listing is forbidden', function () {
    $server = DatabaseServer::factory()->create();

    listBackupDatabases($server, User::factory()->withAllAbilitiesExcept(Ability::RunBackups->value)->create())
        ->assertForbidden();
});

test('a Redis server has no databases to pick', function () {
    listBackupDatabases(DatabaseServer::factory()->redis()->create())->assertForbidden();
});

test('a directly reachable server lists its databases within the configuration pattern', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    Backup::factory()->for($server)->pattern('^prod_')->create();
    $this->mock(DatabaseProvider::class)->shouldReceive('listDatabasesForServer')->once()
        ->andReturn(['prod_users', 'prod_orders', 'staging_db']);

    listBackupDatabases($server)
        ->assertJsonPath('configurations.0.source', BackupDatabaseOptionsQuery::SOURCE_SERVER)
        ->assertJsonPath('configurations.0.databases', ['prod_users', 'prod_orders']);
});

test('a server whose databases cannot be listed says so instead of offering any', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    Backup::factory()->for($server)->create(['database_selection_mode' => DatabaseSelectionMode::All->value]);
    $this->mock(DatabaseProvider::class)->shouldReceive('listDatabasesForServer')->andThrow(new RuntimeException('Connection refused'));

    listBackupDatabases($server)
        ->assertJsonPath('configurations.0.databases', [])
        ->assertJsonPath('configurations.0.problem', 'unlisted')
        ->assertJsonPath('configurations.0.detail', 'Connection refused');
});

test('a configuration with nothing to offer says why', function (bool $behindAgent, string $problem) {
    $server = DatabaseServer::factory()->withoutBackups()->create(['agent_id' => $behindAgent ? Agent::factory()->create()->id : null]);
    Backup::factory()->for($server)->pattern('^prod_')->create();
    $this->mock(DatabaseProvider::class)->shouldReceive('listDatabasesForServer')->andReturn(['staging_db']);

    listBackupDatabases($server)
        ->assertJsonPath('configurations.0.databases', [])
        ->assertJsonPath('configurations.0.problem', $problem);
})->with([
    'a directly reachable server with no matching database' => [false, 'empty'],
    'an agent-backed server never backed up' => [true, 'no-history'],
]);

test('an agent-backed server offers the databases its configuration backed up before, within its pattern', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create(['agent_id' => Agent::factory()->create()->id]);
    $backup = Backup::factory()->for($server)->pattern('^prod_')->create();
    $failedJob = BackupJob::create(['status' => 'failed']);
    Snapshot::factory()->forServer($server)->create(['backup_id' => $backup->id, 'database_name' => 'prod_orders']);
    Snapshot::factory()->forServer($server)->create(['backup_id' => $backup->id, 'database_name' => 'prod_app']);
    Snapshot::factory()->forServer($server)->create(['backup_id' => $backup->id, 'database_name' => 'prod_app']);
    Snapshot::factory()->forServer($server)->create(['backup_id' => $backup->id, 'database_name' => 'staging_app']);
    Snapshot::factory()->forServer($server)->create(['backup_id' => $backup->id, 'database_name' => 'prod_users', 'backup_job_id' => $failedJob->id]);

    listBackupDatabases($server)
        ->assertJsonPath('configurations.0.source', BackupDatabaseOptionsQuery::SOURCE_HISTORY)
        ->assertJsonPath('configurations.0.databases', ['prod_app', 'prod_orders']);
});

test('another organization\'s server is not found', function () {
    $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

    listBackupDatabases($server)->assertNotFound();
});
