<?php

use App\Enums\Ability;
use App\Facades\AppConfig;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;

function adminerUser(): User
{
    return User::factory()->withAbilities([Ability::UseAdminer->value])->create();
}

test('use-adminer allows opening Adminer on a server', function () {
    $server = DatabaseServer::factory()->create(['database_type' => 'mysql']);

    $this->actingAs(adminerUser())
        ->postJson(route('database-servers.adminer-session.store', $server))
        ->assertOk()
        ->assertExactJson(['url' => route('adminer')])
        ->assertSessionHas('adminer_server_id', $server->id);
});

test('without use-adminer, opening Adminer is forbidden', function () {
    $server = DatabaseServer::factory()->create(['database_type' => 'mysql']);

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::UseAdminer->value)->create())
        ->postJson(route('database-servers.adminer-session.store', $server))
        ->assertForbidden()
        ->assertSessionMissing('adminer_server_id');
});

test('while Adminer is switched off, it is forbidden even with use-adminer', function () {
    AppConfig::set('app.adminer_enabled', false);
    $server = DatabaseServer::factory()->create(['database_type' => 'mysql']);

    $this->actingAs(adminerUser())
        ->postJson(route('database-servers.adminer-session.store', $server))
        ->assertForbidden();
});

test('Adminer cannot open a server it cannot reach', function (Closure $server) {
    $this->actingAs(adminerUser())
        ->postJson(route('database-servers.adminer-session.store', $server()))
        ->assertForbidden();
})->with([
    'redis' => [fn () => DatabaseServer::factory()->redis()->create()],
    'mongodb' => [fn () => DatabaseServer::factory()->mongodb()->create()],
    'behind an SSH tunnel' => [fn () => DatabaseServer::factory()->withSshTunnel()->create(['database_type' => 'mysql'])],
]);

test('the demo user may open Adminer', function () {
    config(['app.demo_mode' => true]);
    $server = DatabaseServer::factory()->create(['database_type' => 'mysql']);

    $this->actingAs(User::factory()->withAbilities([])->create(['email' => User::DEMO_EMAIL]))
        ->postJson(route('database-servers.adminer-session.store', $server))
        ->assertOk();
});

test('another organization\'s server is not found', function () {
    $server = DatabaseServer::factory()->create(['database_type' => 'mysql', 'organization_id' => Organization::factory()->create()->id]);

    $this->actingAs(adminerUser())
        ->postJson(route('database-servers.adminer-session.store', $server))
        ->assertNotFound()
        ->assertSessionMissing('adminer_server_id');
});
