<?php

use App\Enums\Ability;
use App\Models\DatabaseServer;
use App\Models\DatabaseServerSshConfig;
use App\Models\User;
use App\Services\SshTunnelService;

function sshTester(): User
{
    return User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create();
}

test('manage-database-servers tests the SSH settings of the form', function () {
    $this->mock(SshTunnelService::class)
        ->shouldReceive('testConnection')
        ->once()
        ->withArgs(fn (DatabaseServerSshConfig $config) => $config->host === 'bastion.example.com' && $config->password === 'secret' && $config->compression)
        ->andReturn(['success' => true, 'message' => 'SSH connection successful']);

    $this->actingAs(sshTester())
        ->postJson(route('ssh-connection-tests.store'), [
            'ssh_enabled' => true,
            'ssh_config_mode' => 'create',
            'ssh_host' => 'bastion.example.com',
            'ssh_port' => 22,
            'ssh_username' => 'deploy',
            'ssh_auth_type' => 'password',
            'ssh_password' => 'secret',
            'ssh_compression' => true,
        ])
        ->assertOk()
        ->assertJson(['success' => true, 'message' => 'SSH connection successful']);
});

test('a missing SSH field says which one', function () {
    $this->actingAs(sshTester())
        ->postJson(route('ssh-connection-tests.store'), ['ssh_host' => 'bastion.example.com', 'ssh_port' => 22, 'ssh_username' => 'deploy', 'ssh_auth_type' => 'key'])
        ->assertJsonValidationErrors(['ssh_private_key' => 'The ssh private key field is required.']);
});

test('a saved configuration is tested with its stored secrets, but a replacement key without the stored passphrase', function () {
    $config = DatabaseServerSshConfig::factory()->withKeyAuthAndPassphrase()->create();
    DatabaseServer::factory()->create(['ssh_config_id' => $config->id]);
    $fields = ['ssh_config_mode' => 'existing', 'ssh_config_id' => $config->id, 'ssh_host' => $config->host, 'ssh_port' => $config->port, 'ssh_username' => $config->username, 'ssh_auth_type' => 'key'];

    $tunnel = $this->mock(SshTunnelService::class);
    $tunnel->shouldReceive('testConnection')
        ->once()
        ->withArgs(fn (DatabaseServerSshConfig $tested) => $tested->private_key === $config->private_key && $tested->key_passphrase === $config->key_passphrase)
        ->andReturn(['success' => true, 'message' => 'ok']);
    $tunnel->shouldReceive('testConnection')
        ->once()
        ->withArgs(fn (DatabaseServerSshConfig $tested) => $tested->private_key === 'NEW_KEY' && blank($tested->key_passphrase))
        ->andReturn(['success' => true, 'message' => 'ok']);

    $this->actingAs(sshTester())->postJson(route('ssh-connection-tests.store'), $fields)->assertJsonPath('success', true);
    $this->postJson(route('ssh-connection-tests.store'), [...$fields, 'ssh_private_key' => 'NEW_KEY'])->assertJsonPath('success', true);
});

test('without manage-database-servers, testing SSH is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
        ->postJson(route('ssh-connection-tests.store'), ['ssh_host' => 'h'])
        ->assertForbidden();
});
