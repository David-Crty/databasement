<?php

use App\Enums\Ability;
use App\Models\User;

test('manage-database-servers generates a keypair named after the server', function () {
    $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
        ->postJson(route('ssh-keys.store'), ['name' => 'Prod MySQL', 'ssh_host' => 'bastion.example.com'])
        ->assertOk()
        ->assertJsonPath('privateKey', fn (string $key) => str_starts_with($key, '-----BEGIN OPENSSH PRIVATE KEY-----'))
        ->assertJsonPath('publicKey', fn (string $key) => preg_match('/^ssh-ed25519 [A-Za-z0-9+\/=]+ databasement:prod-mysql$/', $key) === 1);
});

test('without a name the key is named after the SSH host', function () {
    $this->actingAs(User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create())
        ->postJson(route('ssh-keys.store'), ['name' => '', 'ssh_host' => 'bastion.example.com'])
        ->assertJsonPath('publicKey', fn (string $key) => str_ends_with($key, 'databasement:bastion-example-com'));
});

test('without manage-database-servers, generating a key is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
        ->postJson(route('ssh-keys.store'), ['name' => 'x'])
        ->assertForbidden();
});
