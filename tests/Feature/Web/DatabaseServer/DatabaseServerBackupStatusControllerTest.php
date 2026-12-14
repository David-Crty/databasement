<?php

use App\Enums\Ability;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;

test('manage-database-servers allows turning a server\'s backups off and on', function () {
    $server = DatabaseServer::factory()->create(['backups_enabled' => true]);
    $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create());

    $this->put(route('database-servers.backup-status.update', $server), ['enabled' => false])
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Backups disabled successfully!');
    expect($server->fresh()->backups_enabled)->toBeFalse();

    $this->put(route('database-servers.backup-status.update', $server), ['enabled' => true])
        ->assertInertiaFlash('toast.message', 'Backups enabled successfully!');
    expect($server->fresh()->backups_enabled)->toBeTrue();
});

test('without manage-database-servers, turning backups off is forbidden', function () {
    $server = DatabaseServer::factory()->create(['backups_enabled' => true]);

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
        ->put(route('database-servers.backup-status.update', $server), ['enabled' => false])
        ->assertForbidden();

    expect($server->fresh()->backups_enabled)->toBeTrue();
});

test('another organization\'s server is not found', function () {
    $server = DatabaseServer::factory()->create(['backups_enabled' => true, 'organization_id' => Organization::factory()->create()->id]);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
        ->put(route('database-servers.backup-status.update', $server), ['enabled' => false])
        ->assertNotFound();
});
