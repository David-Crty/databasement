<?php

use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;

test('any member reads a backup job with its logs', function () {
    $server = DatabaseServer::factory()->create(['name' => 'Production', 'database_names' => ['app']]);
    $job = Snapshot::factory()->forServer($server)->withFile()->create(['database_name' => 'app'])->job;
    $job->log('Dump started', 'info', ['tables' => 3]);
    $job->logCommand('mysqldump app', "line 1\nline 2", 0);

    $this->actingAs(User::factory()->withAbilities([])->create())
        ->getJson(route('backup-jobs.show', $job))
        ->assertOk()
        ->assertJsonPath('kind', 'backup')
        ->assertJsonPath('title', 'Production / app')
        ->assertJsonPath('otherOrganization', null)
        ->assertJsonPath('can.cancel', false)
        ->assertJsonPath('logs.0.message', 'Dump started')
        ->assertJsonPath('logs.0.context', "{\n    \"tables\": 3\n}")
        ->assertJsonPath('logs.1.command', 'mysqldump app')
        ->assertJsonPath('logs.1.state', 'success')
        ->assertJsonPath('logs.1.output', [['text' => 'line 1', 'truncated' => false], ['text' => 'line 2', 'truncated' => false]]);
});

test('a restore job names its target', function () {
    $restore = Restore::factory()->withStatus('running')->create(['schema_name' => 'restored_db']);

    $this->actingAs(User::factory()->create())
        ->getJson(route('backup-jobs.show', $restore->job))
        ->assertJsonPath('kind', 'restore')
        ->assertJsonPath('title', "{$restore->targetServer->name} / restored_db")
        ->assertJsonPath('restoreTarget', "{$restore->targetServer->name} / restored_db");
});

test('the command heartbeat shows only while a command runs', function (string $status, bool $withHeartbeat, bool $shown) {
    $job = Snapshot::factory()->create()->job;
    $job->update(['status' => $status, 'command_heartbeat_at' => $withHeartbeat ? now()->subSeconds(10) : null]);

    $heartbeat = $this->actingAs(User::factory()->create())
        ->getJson(route('backup-jobs.show', $job))
        ->json('heartbeat');

    expect($heartbeat !== null)->toBe($shown);
})->with([
    'running command' => ['running', true, true],
    'no command running, or an agent up to 1.8.4' => ['running', false, false],
    'finished job' => ['completed', true, false],
]);

test('a member of the job\'s other organization reads it, with the servers and a warning', function () {
    $user = User::factory()->create();
    $otherOrg = Organization::factory()->create(['name' => 'OtherOrg']);
    attachUserToOrg($user, $otherOrg, 'member');
    $server = DatabaseServer::factory()->create(['name' => 'CrossOrgServer', 'organization_id' => $otherOrg->id]);
    $restore = Restore::factory()->create([
        'snapshot_id' => Snapshot::factory()->forServer($server)->withFile()->create()->id,
        'target_server_id' => $server->id,
        'schema_name' => 'cross_org_schema',
    ]);

    $this->actingAs($user)
        ->getJson(route('backup-jobs.show', $restore->job))
        ->assertOk()
        ->assertJsonPath('title', 'CrossOrgServer / cross_org_schema')
        ->assertJsonPath('otherOrganization', 'OtherOrg');
});

test('a job of an organization the user is not in is forbidden', function () {
    $job = foreignSnapshot()->job;
    $job->log('mariadb-dump --host=other-org-host', 'info');

    $this->actingAs(User::factory()->create())
        ->getJson(route('backup-jobs.show', $job))
        ->assertForbidden()
        ->assertDontSee('other-org-host');
});
