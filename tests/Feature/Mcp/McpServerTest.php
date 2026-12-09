<?php

use App\Actions\Backup\TriggerBackupAction;
use App\Actions\Restore\DispatchRestoreAction;
use App\Enums\Ability;
use App\Enums\BackupDiscoveryState;
use App\Jobs\ProcessBackupJob;
use App\Jobs\ProcessRestoreJob;
use App\Mcp\Servers\DatabasementServer;
use App\Mcp\Tools\GetJobStatusTool;
use App\Mcp\Tools\ListDatabaseServersTool;
use App\Mcp\Tools\ListOrganizationsTool;
use App\Mcp\Tools\ListSnapshotsTool;
use App\Mcp\Tools\TriggerBackupTool;
use App\Mcp\Tools\TriggerRestoreTool;
use App\Models\Backup;
use App\Models\BackupJob;
use App\Models\Organization;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;
use App\Services\Backup\DTO\TriggerBackupResult;
use Illuminate\Support\Facades\Queue;

test('list database servers returns server data', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['name' => 'My MySQL']);

    $response = DatabasementServer::actingAs($user)->tool(ListDatabaseServersTool::class);

    $response->assertOk()
        ->assertSee('My MySQL')
        ->assertSee($server->id);
});

test('list database servers filters by type', function () {
    $user = User::factory()->create();
    createDatabaseServer(['name' => 'MySQL Server', 'database_type' => 'mysql']);
    createDatabaseServer(['name' => 'Postgres Server', 'database_type' => 'postgres']);

    $response = DatabasementServer::actingAs($user)->tool(ListDatabaseServersTool::class, [
        'database_type' => 'mysql',
    ]);

    $response->assertOk()
        ->assertSee('MySQL Server')
        ->assertDontSee('Postgres Server');
});

test('list database servers returns empty message when none exist', function () {
    $user = User::factory()->create();

    $response = DatabasementServer::actingAs($user)->tool(ListDatabaseServersTool::class);

    $response->assertOk()
        ->assertSee('No database servers found');
});

test('list snapshots returns snapshot data', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['name' => 'Test Server']);
    $snapshot = Snapshot::factory()->forServer($server)->create([
        'database_name' => 'mydb',
    ]);

    $response = DatabasementServer::actingAs($user)->tool(ListSnapshotsTool::class);

    $response->assertOk()
        ->assertSee('mydb')
        ->assertSee($snapshot->id);
});

test('list snapshots filters by server', function () {
    $user = User::factory()->create();
    $server1 = createDatabaseServer(['name' => 'Server 1']);
    $server2 = createDatabaseServer(['name' => 'Server 2']);
    Snapshot::factory()->forServer($server1)->create(['database_name' => 'db_one']);
    Snapshot::factory()->forServer($server2)->create(['database_name' => 'db_two']);

    $response = DatabasementServer::actingAs($user)->tool(ListSnapshotsTool::class, [
        'database_server_id' => $server1->id,
    ]);

    $response->assertOk()
        ->assertSee('db_one')
        ->assertDontSee('db_two');
});

test('trigger backup dispatches job', function () {
    Queue::fake();
    $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();
    $server = createDatabaseServer(['database_names' => ['testdb']]);

    $response = DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
    ]);

    $response->assertOk()
        ->assertSee('Backup started successfully');

    Queue::assertPushed(ProcessBackupJob::class);
});

test('trigger backup is rejected without the run-backups ability', function () {
    $user = User::factory()->withAllAbilitiesExcept(Ability::RunBackups->value)->create();
    $server = createDatabaseServer();

    $response = DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
    ]);

    $response->assertHasErrors();
});

test('trigger restore dispatches job', function () {
    Queue::fake();
    $user = User::factory()->withAbilities([Ability::OperateRestores->value])->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);
    $snapshot = Snapshot::factory()->forServer($server)->create();

    $response = DatabasementServer::actingAs($user)->tool(TriggerRestoreTool::class, [
        'snapshot_id' => $snapshot->id,
        'database_server_id' => $server->id,
        'schema_name' => 'restore_target',
    ]);

    $response->assertOk()
        ->assertSee('Restore started successfully');

    Queue::assertPushed(ProcessRestoreJob::class);
});

test('trigger restore reports a restore its agent cannot be given', function () {
    $user = User::factory()->withAbilities([Ability::OperateRestores->value])->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);
    $snapshot = Snapshot::factory()->forServer($server)->create();
    DispatchRestoreAction::shouldRun()->andThrow(new RuntimeException('No copy of this snapshot is available on a volume the agent can reach.'));

    $response = DatabasementServer::actingAs($user)->tool(TriggerRestoreTool::class, [
        'snapshot_id' => $snapshot->id,
        'database_server_id' => $server->id,
        'schema_name' => 'restore_target',
    ]);

    $response->assertHasErrors(['No copy of this snapshot is available on a volume the agent can reach.']);
});

test('trigger restore rejects type mismatch', function () {
    Queue::fake();
    $user = User::factory()->create();
    $mysqlServer = createDatabaseServer(['database_type' => 'mysql']);
    $pgServer = createDatabaseServer(['database_type' => 'postgres']);
    $snapshot = Snapshot::factory()->forServer($mysqlServer)->create();

    $response = DatabasementServer::actingAs($user)->tool(TriggerRestoreTool::class, [
        'snapshot_id' => $snapshot->id,
        'database_server_id' => $pgServer->id,
        'schema_name' => 'restore_target',
    ]);

    $response->assertHasErrors();
    Queue::assertNothingPushed();
});

test('trigger restore validates the schema name against the target server type', function () {
    Queue::fake();
    $user = User::factory()->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);
    $snapshot = Snapshot::factory()->forServer($server)->create();

    $response = DatabasementServer::actingAs($user)->tool(TriggerRestoreTool::class, [
        'snapshot_id' => $snapshot->id,
        'database_server_id' => $server->id,
        'schema_name' => '-restore_target',
    ]);

    $response->assertHasErrors();
    Queue::assertNothingPushed();
});

test('trigger restore is rejected without the operate-restores ability', function () {
    $user = User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);
    $snapshot = Snapshot::factory()->forServer($server)->create();

    $response = DatabasementServer::actingAs($user)->tool(TriggerRestoreTool::class, [
        'snapshot_id' => $snapshot->id,
        'database_server_id' => $server->id,
        'schema_name' => 'restore_target',
    ]);

    $response->assertHasErrors();
});

test('trigger restore does not reach another organization\'s snapshot', function () {
    Queue::fake();
    $user = User::factory()->withAbilities([Ability::OperateRestores->value])->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);

    $response = DatabasementServer::actingAs($user)->tool(TriggerRestoreTool::class, [
        'snapshot_id' => foreignSnapshot()->id,
        'database_server_id' => $server->id,
        'schema_name' => 'exfil_db',
    ]);

    $response->assertHasErrors(['Snapshot or database server not found.']);
    expect(Restore::count())->toBe(0);
    Queue::assertNothingPushed();
});

test('get job status returns status info', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['name' => 'Status Server']);
    $snapshot = Snapshot::factory()->forServer($server)->create([
        'database_name' => 'status_db',
    ]);

    $response = DatabasementServer::actingAs($user)->tool(GetJobStatusTool::class, [
        'job_id' => $snapshot->backup_job_id,
    ]);

    $response->assertOk()
        ->assertSee('completed')
        ->assertSee('status_db');
});

test('get job status does not reach another organization\'s job', function () {
    $user = User::factory()->create();
    $foreign = foreignSnapshot();

    $response = DatabasementServer::actingAs($user)->tool(GetJobStatusTool::class, [
        'job_id' => $foreign->backup_job_id,
    ]);

    $response->assertHasErrors();
});

test('list database servers includes backup configuration', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['name' => 'Configured Server', 'backups_enabled' => true]);

    $response = DatabasementServer::actingAs($user)->tool(ListDatabaseServersTool::class);

    $response->assertOk()
        ->assertSee('Configured Server')
        ->assertSee('Backups: 1')
        ->assertSee('cron:')
        ->assertSee('Backups enabled: yes');
});

test('list database servers shows unconfigured backup', function () {
    $user = User::factory()->create();

    \App\Models\DatabaseServer::create([
        'name' => 'No Backup Server',
        'host' => 'localhost',
        'port' => 3306,
        'database_type' => 'mysql',
        'username' => 'root',
        'password' => 'secret',
        'organization_id' => \App\Models\Organization::first()->id,
    ]);

    $response = DatabasementServer::actingAs($user)->tool(ListDatabaseServersTool::class);

    $response->assertOk()
        ->assertSee('No Backup Server')
        ->assertSee('Backups: not configured');
});

test('list snapshots returns empty message when none exist', function () {
    $user = User::factory()->create();

    $response = DatabasementServer::actingAs($user)->tool(ListSnapshotsTool::class);

    $response->assertOk()
        ->assertSee('No snapshots found');
});

test('list snapshots includes snapshot details', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['name' => 'Detail Server']);
    $snapshot = Snapshot::factory()->forServer($server)->create([
        'database_name' => 'detail_db',
    ]);

    $response = DatabasementServer::actingAs($user)->tool(ListSnapshotsTool::class);

    $response->assertOk()
        ->assertSee('detail_db')
        ->assertSee('Detail Server')
        ->assertSee('Status:')
        ->assertSee('Volume:');
});

test('trigger backup returns snapshot ids', function () {
    Queue::fake();
    $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();
    $server = createDatabaseServer(['database_names' => ['db1', 'db2']]);

    $response = DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
    ]);

    $response->assertOk()
        ->assertSee('Job ID:')
        ->assertSee('Use get-job-status');
});

test('trigger backup rejects server without backup config', function () {
    Queue::fake();
    $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();

    // Create server without the factory's afterCreating hook
    $server = \App\Models\DatabaseServer::create([
        'name' => 'No Backup Server',
        'host' => 'localhost',
        'port' => 3306,
        'database_type' => 'mysql',
        'username' => 'root',
        'password' => 'secret',
        'database_names' => ['testdb'],
        'database_selection_mode' => 'selected',
        'organization_id' => \App\Models\Organization::first()->id,
    ]);

    $response = DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
    ]);

    $response->assertHasErrors(['No backup configuration found for this database server.']);
});

test('trigger backup says when the server\'s backups are disabled', function () {
    Queue::fake();
    $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();
    $server = createDatabaseServer(['backups_enabled' => false]);

    $response = DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
    ]);

    $response->assertHasErrors(['Backups are disabled for this database server.']);
    Queue::assertNothingPushed();
});

test('trigger backup targets a specific backup id when provided', function () {
    $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);
    $secondBackup = Backup::factory()->for($server)->create();

    TriggerBackupAction::shouldRun()
        ->once()
        ->withArgs(fn (Backup $backup) => $backup->is($secondBackup))
        ->andReturn(new TriggerBackupResult([], BackupDiscoveryState::NotNeeded));

    DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
        'backup_id' => $secondBackup->id,
    ])->assertOk();
});

test('trigger backup rejects a backup id that does not belong to the server', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['database_type' => 'mysql']);

    // Create a Backup on a *different* server
    $otherServer = createDatabaseServer(['database_type' => 'mysql']);
    $otherBackup = $otherServer->backups->first();

    $response = DatabasementServer::actingAs($user)->tool(TriggerBackupTool::class, [
        'database_server_id' => $server->id,
        'backup_id' => $otherBackup->id,
    ]);

    $response->assertHasErrors();
});

test('get job status shows restore job details', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer(['name' => 'Restore Server', 'database_type' => 'mysql']);
    $snapshot = Snapshot::factory()->forServer($server)->create([
        'database_name' => 'restore_db',
    ]);

    $job = BackupJob::create([
        'status' => 'completed',
        'started_at' => now()->subMinutes(5),
        'completed_at' => now(),
        'duration_ms' => 300000,
    ]);

    Restore::create([
        'backup_job_id' => $job->id,
        'snapshot_id' => $snapshot->id,
        'target_server_id' => $server->id,
        'schema_name' => 'restored_schema',
    ]);

    $response = DatabasementServer::actingAs($user)->tool(GetJobStatusTool::class, [
        'job_id' => $job->id,
    ]);

    $response->assertOk()
        ->assertSee('Type: restore')
        ->assertSee('restore_db')
        ->assertSee('Restore Server')
        ->assertSee('Started:')
        ->assertSee('Completed:')
        ->assertSee('Duration:');
});

test('get job status shows error message for failed jobs', function () {
    $user = User::factory()->create();
    $server = createDatabaseServer();
    $snapshot = Snapshot::factory()->forServer($server)->create();

    $snapshot->job->update([
        'status' => 'failed',
        'started_at' => now()->subMinutes(1),
        'completed_at' => now(),
        'duration_ms' => 60000,
        'error_message' => 'Connection refused',
    ]);

    $response = DatabasementServer::actingAs($user)->tool(GetJobStatusTool::class, [
        'job_id' => $snapshot->backup_job_id,
    ]);

    $response->assertOk()
        ->assertSee('failed')
        ->assertSee('Error: Connection refused');
});

test('web mcp route requires authentication', function () {
    $this->postJson('/mcp')->assertUnauthorized();
});

test('list organizations shows user orgs with active indicator', function () {
    $user = User::factory()->create();
    $otherOrg = Organization::factory()->create(['name' => 'Other Org']);
    attachUserToOrg($user, $otherOrg, 'member');

    $response = DatabasementServer::actingAs($user)->tool(ListOrganizationsTool::class);

    $response->assertOk()
        ->assertSee('Your Organizations (2)')
        ->assertSee('(active)')
        ->assertSee('Other Org');
});

test('list database servers only returns servers from current org', function () {
    $user = User::factory()->create();
    $otherOrg = Organization::factory()->create(['name' => 'Other Org']);

    createDatabaseServer(['name' => 'My Server']);
    \App\Models\DatabaseServer::factory()->create(['name' => 'Other Server', 'organization_id' => $otherOrg->id]);

    $response = DatabasementServer::actingAs($user)->tool(ListDatabaseServersTool::class);

    $response->assertOk()
        ->assertSee('My Server')
        ->assertDontSee('Other Server');
});
