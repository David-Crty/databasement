<?php

use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;

test('a super admin opens a server of another organization, switching to it', function () {
    $organization = Organization::factory()->create();
    $server = DatabaseServer::factory()->create(['organization_id' => $organization->id]);

    $this->actingAs(User::factory()->superAdmin()->create())
        ->post(route('cross-organization-server-visits.store', $server->id))
        ->assertRedirect(route('database-servers.show', $server))
        ->assertCookie(CurrentOrganization::COOKIE_NAME, $organization->id);
});

test('a member cannot open another organization\'s server', function () {
    [, $server] = foreignServer();

    $this->actingAs(User::factory()->create())
        ->post(route('cross-organization-server-visits.store', $server->id))
        ->assertForbidden();
});
