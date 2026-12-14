<?php

use App\Enums\Ability;
use App\Models\Agent;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Models\User;
use App\Models\Volume;
use App\Services\Backup\Databases\DatabaseProvider;
use Mockery\MockInterface;

beforeEach(function () {
    $this->actingAs(User::factory()->withAbilities([Ability::OperateRestores->value])->create());
});

test('a target lists its databases and names the restore after the snapshot', function () {
    $this->mock(DatabaseProvider::class, fn (MockInterface $mock) => $mock->shouldReceive('listDatabasesForServer')->andReturn(['orders_db', 'staging_db']));
    $target = DatabaseServer::factory()->create(['database_type' => 'mysql', 'name' => 'Staging']);
    $snapshot = Snapshot::factory()->withFile()->create(['database_name' => 'mydb']);

    $this->getJson(route('restore-targets.show', [$target, 'snapshot_id' => $snapshot->id]))
        ->assertOk()
        ->assertJsonPath('target.name', 'Staging')
        ->assertJsonPath('target.type', 'mysql')
        ->assertJsonPath('databases', ['orders_db', 'staging_db'])
        ->assertJsonPath('schemaName', 'mydb')
        ->assertJsonCount(1, 'files');
});

test('an unreachable target still answers, with no databases', function () {
    $this->mock(DatabaseProvider::class, fn (MockInterface $mock) => $mock->shouldReceive('listDatabasesForServer')->andThrow(new RuntimeException('offline')));

    $this->getJson(route('restore-targets.show', DatabaseServer::factory()->create()))
        ->assertOk()
        ->assertJsonPath('databases', [])
        ->assertJsonPath('schemaName', null);
});

test('a sqlite target restores over the file it points at', function () {
    $this->mock(DatabaseProvider::class, fn (MockInterface $mock) => $mock->shouldReceive('listDatabasesForServer')->andReturn([]));
    $target = DatabaseServer::factory()->sqlite()->create(['database_names' => ['/data/production.sqlite']]);
    $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->sqlite()->create())->withFile()->create();

    $this->getJson(route('restore-targets.show', [$target, 'snapshot_id' => $snapshot->id]))
        ->assertJsonPath('schemaName', '/data/production.sqlite');
});

test('a snapshot on several volumes offers each copy', function () {
    $this->mock(DatabaseProvider::class, fn (MockInterface $mock) => $mock->shouldReceive('listDatabasesForServer')->andReturn([]));
    $snapshot = Snapshot::factory()->onVolumes(Volume::factory()->local()->create(['name' => 'Volume A']), Volume::factory()->local()->create(['name' => 'Volume B']))->create();

    $labels = collect($this->getJson(route('restore-targets.show', [DatabaseServer::factory()->create(['database_type' => $snapshot->database_type]), 'snapshot_id' => $snapshot->id]))->json('files'))->pluck('label')->all();

    expect($labels)->toBe(['Volume A', 'Volume B']);
});

test('a target behind an agent is offered only the copies its agent can reach', function () {
    $this->mock(DatabaseProvider::class, fn (MockInterface $mock) => $mock->shouldReceive('listDatabasesForServer')->andReturn([]));
    $agentTarget = DatabaseServer::factory()->create(['database_type' => 'mysql', 'agent_id' => Agent::factory()->create()->id]);
    $s3 = Volume::factory()->s3()->create();
    $otherS3 = Volume::factory()->s3()->create();
    $snapshot = Snapshot::factory()->forServer(DatabaseServer::factory()->create(['database_type' => 'mysql']))->onVolumes(Volume::factory()->local()->create(), $s3, $otherS3)->create();

    $labels = collect($this->getJson(route('restore-targets.show', [$agentTarget, 'snapshot_id' => $snapshot->id]))->json('files'))->pluck('label')->all();

    expect($labels)->toBe([$s3->name, $otherS3->name]);
});

test('without operate-restores, reading a target is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::OperateRestores->value)->create())
        ->getJson(route('restore-targets.show', DatabaseServer::factory()->create()))
        ->assertForbidden();
});

test('another organization\'s server or snapshot cannot be read', function () {
    [, $foreignServer] = foreignServer();

    $this->getJson(route('restore-targets.show', $foreignServer))->assertNotFound();
    $this->getJson(route('restore-targets.show', [DatabaseServer::factory()->create(), 'snapshot_id' => foreignSnapshot()->id]))->assertNotFound();
});
