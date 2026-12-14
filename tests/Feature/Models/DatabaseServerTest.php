<?php

use App\Models\Agent;
use App\Models\Backup;
use App\Models\DatabaseServer;
use App\Models\DatabaseServerSshConfig;

test('forConnectionTest creates temporary server with SSH config', function () {
    $sshConfig = DatabaseServerSshConfig::factory()->create([
        'host' => 'bastion.example.com',
        'username' => 'tunnel_user',
    ]);

    $server = DatabaseServer::forConnectionTest([
        'host' => 'private-db.internal',
        'port' => 3306,
        'database_type' => 'mysql',
        'username' => 'dbuser',
        'password' => 'secret',
    ], $sshConfig);

    expect($server->host)->toBe('private-db.internal')
        ->and($server->port)->toBe(3306)
        ->and($server->username)->toBe('dbuser')
        ->and($server->requiresSshTunnel())->toBeTrue()
        ->and($server->sshConfig)->toBe($sshConfig)
        ->and($server->exists)->toBeFalse(); // Not persisted
});

test('forConnectionTest creates temporary server without SSH config', function () {
    $server = DatabaseServer::forConnectionTest([
        'host' => 'db.example.com',
        'port' => 5432,
        'database_type' => 'postgres',
        'username' => 'pguser',
        'password' => 'secret',
    ]);

    expect($server->host)->toBe('db.example.com')
        ->and($server->port)->toBe(5432)
        ->and($server->requiresSshTunnel())->toBeFalse()
        ->and($server->sshConfig)->toBeNull()
        ->and($server->exists)->toBeFalse();
});

test('forConnectionTest uses default port when not specified', function () {
    $server = DatabaseServer::forConnectionTest([
        'host' => 'db.example.com',
    ]);

    expect($server->port)->toBe(3306); // Default MySQL port
});

test('getConnectionLabel returns basename for SQLite', function () {
    $server = DatabaseServer::factory()->make([
        'database_type' => 'sqlite',
    ]);
    // Simulate the form's connection test state where paths aren't yet persisted
    $server->pendingDatabaseNames = ['/var/data/myapp.sqlite'];

    expect($server->getConnectionLabel())->toBe('myapp.sqlite')
        ->and($server->getConnectionDetails())->toBe('/var/data/myapp.sqlite');
});

test('getConnectionLabel returns host:port for client-server databases', function () {
    $server = DatabaseServer::factory()->make([
        'database_type' => 'mysql',
        'host' => 'db.example.com',
        'port' => 3306,
    ]);

    expect($server->getConnectionLabel())->toBe('db.example.com:3306')
        ->and($server->getConnectionDetails())->toBe('db.example.com:3306');
});

test('getSshDisplayName returns null when SSH not configured', function () {
    $server = DatabaseServer::factory()->make();

    expect($server->getSshDisplayName())->toBeNull();
});

test('getSshDisplayName returns display name when SSH configured', function () {
    $server = DatabaseServer::factory()->withSshTunnel()->create();

    expect($server->getSshDisplayName())->not->toBeNull()
        ->and($server->getSshDisplayName())->toContain('@'); // Format: user@host:port
});

test('supportsAdminer is false for agent-backed servers', function () {
    $agent = Agent::factory()->create();
    $agentBacked = DatabaseServer::factory()->create([
        'database_type' => 'mysql',
        'agent_id' => $agent->id,
    ]);
    $direct = DatabaseServer::factory()->create([
        'database_type' => 'mysql',
        'agent_id' => null,
    ]);

    expect($agentBacked->supportsAdminer())->toBeFalse()
        ->and($direct->supportsAdminer())->toBeTrue();
});

test('requiresSftpTransfer returns correct value', function () {
    $sqliteWithSsh = DatabaseServer::factory()->sqliteRemote()->create();
    $sqliteLocal = DatabaseServer::factory()->sqlite()->create();
    $mysqlWithSsh = DatabaseServer::factory()->withSshTunnel()->create();

    expect($sqliteWithSsh->ssh_config_id)->not->toBeNull()
        ->and($sqliteWithSsh->requiresSftpTransfer())->toBeTrue()
        ->and($sqliteLocal->requiresSftpTransfer())->toBeFalse()
        ->and($mysqlWithSsh->requiresSftpTransfer())->toBeFalse();
});

test('parseExcludedTables normalizes separators, blanks and duplicates', function (mixed $value, array $expected) {
    expect(Backup::parseExcludedTables($value))->toBe($expected);
})->with([
    'comma separated' => ['web_api_log, web_service_log', ['web_api_log', 'web_service_log']],
    'newline separated' => ["web_api_log\nweb_service_log", ['web_api_log', 'web_service_log']],
    'mixed separators with blanks' => [" web_api_log ,,\r\n  web_service_log \n", ['web_api_log', 'web_service_log']],
    'duplicates collapsed' => ['audit_log, audit_log', ['audit_log']],
    'already a list' => [['audit_log'], ['audit_log']],
    'empty string' => ['', []],
    'null' => [null, []],
]);

test('backupToTrigger picks the named configuration, or the oldest one when none is named', function () {
    $server = DatabaseServer::factory()->create();
    $oldest = $server->backups->first();
    $second = Backup::factory()->for($server)->create();
    $server->load('backups');

    expect($server->backupToTrigger($second->id)?->id)->toBe($second->id)
        ->and($server->backupToTrigger(null)?->id)->toBe($oldest->id)
        ->and($server->backupToTrigger(DatabaseServer::factory()->create()->backups->first()->id))->toBeNull();
});

test('requiresSshTunnel returns correct value', function () {
    expect(DatabaseServer::factory()->withSshTunnel()->create()->fresh()->requiresSshTunnel())->toBeTrue()
        ->and(DatabaseServer::factory()->create()->requiresSshTunnel())->toBeFalse();
});

test('SSH config model provides accessor methods', function () {
    $sshConfig = DatabaseServerSshConfig::factory()->create([
        'host' => 'bastion.example.com',
        'port' => 2222,
        'username' => 'myuser',
        'password' => 'test_password',
    ]);

    expect($sshConfig->getDecrypted())->host->toBe('bastion.example.com')->password->toBe('test_password')
        ->and($sshConfig->getSafe())->toHaveKey('host')->not->toHaveKey('password')->not->toHaveKey('private_key')->not->toHaveKey('key_passphrase')
        ->and($sshConfig->getDisplayName())->toBe('myuser@bastion.example.com:2222');
});
