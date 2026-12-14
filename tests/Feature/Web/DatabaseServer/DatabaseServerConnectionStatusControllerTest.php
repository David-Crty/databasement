<?php

use App\Models\Agent;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;
use App\Services\Backup\Databases\DatabaseProvider;

test('any member sees whether a server answers', function (bool $success, string $message) {
    $server = DatabaseServer::factory()->create();
    $this->mock(DatabaseProvider::class)->shouldReceive('testConnectionForServer')->once()
        ->withArgs(fn (DatabaseServer $tested) => $tested->is($server))
        ->andReturn(['success' => $success, 'message' => $message, 'details' => []]);

    $this->actingAs(User::factory()->withAbilities([])->create())
        ->getJson(route('database-servers.connection-status.show', $server))
        ->assertOk()
        ->assertExactJson(['success' => $success, 'message' => $message]);
})->with([
    'reachable' => [true, 'Connection successful'],
    'unreachable' => [false, 'Connection refused'],
]);

test('a server behind an agent is up while its agent is', function (bool $recent, bool $success, string $message) {
    $agent = Agent::factory()->create(['last_heartbeat_at' => $recent ? now() : now()->subMinutes(5)]);
    $server = DatabaseServer::factory()->create(['agent_id' => $agent->id]);
    $this->mock(DatabaseProvider::class)->shouldNotReceive('testConnectionForServer');

    $this->actingAs(User::factory()->create())
        ->getJson(route('database-servers.connection-status.show', $server))
        ->assertExactJson(['success' => $success, 'message' => $message]);
})->with([
    'recent heartbeat' => [true, true, 'Agent online'],
    'stale heartbeat' => [false, false, 'Agent offline'],
]);

test('another organization\'s server is not found', function () {
    $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);
    $this->mock(DatabaseProvider::class)->shouldNotReceive('testConnectionForServer');

    $this->actingAs(User::factory()->create())
        ->getJson(route('database-servers.connection-status.show', $server))
        ->assertNotFound();
});
