<?php

use App\Enums\Ability;
use App\Models\DatabaseServer;
use App\Models\User;
use App\Services\Backup\Databases\DatabaseProvider;

function discoveryUser(): User
{
    return User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create();
}

test('manage-database-servers lists the databases the connection reaches', function () {
    $this->mock(DatabaseProvider::class)
        ->shouldReceive('listDatabasesForServer')
        ->once()
        ->withArgs(fn (DatabaseServer $server) => $server->host === 'db.example.com' && $server->getExtraConfig('connect_timeout') === 5)
        ->andReturn(['app', 'billing']);

    $this->actingAs(discoveryUser())
        ->postJson(route('database-discoveries.store'), ['database_type' => 'mysql', 'host' => 'db.example.com', 'port' => 3306, 'username' => 'root', 'password' => 'x'])
        ->assertOk()
        ->assertJsonPath('databases', ['app', 'billing']);
});

test('a server that cannot be listed gives no databases', function () {
    $this->mock(DatabaseProvider::class)->shouldReceive('listDatabasesForServer')->andThrow(new RuntimeException('Connection refused'));

    $this->actingAs(discoveryUser())
        ->postJson(route('database-discoveries.store'), ['database_type' => 'postgres', 'host' => 'db.example.com'])
        ->assertJsonPath('databases', []);
});

test('types without databases to list, and agent-backed servers, are not asked', function (array $payload) {
    $this->mock(DatabaseProvider::class)->shouldNotReceive('listDatabasesForServer');

    $this->actingAs(discoveryUser())
        ->postJson(route('database-discoveries.store'), $payload)
        ->assertJsonPath('databases', []);
})->with([
    'redis' => [['database_type' => 'redis', 'host' => 'cache']],
    'sqlite' => [['database_type' => 'sqlite']],
    'agent' => [['database_type' => 'mysql', 'host' => 'db', 'agent_id' => 'some-agent']],
]);

test('without manage-database-servers, listing is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
        ->postJson(route('database-discoveries.store'), ['database_type' => 'mysql'])
        ->assertForbidden();
});
