<?php

use App\Enums\Ability;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;
use App\Services\Backup\Databases\DatabaseProvider;
use Illuminate\Support\Facades\DB;

/**
 * @return array<string, mixed>
 */
function connectionTestPayload(array $overrides = []): array
{
    return [
        'database_type' => 'mysql',
        'host' => 'mysql.example.com',
        'port' => 3306,
        'username' => 'dbuser',
        'password' => 'secret123',
        'ssh_enabled' => false,
        ...$overrides,
    ];
}

function connectionTester(): User
{
    return User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create();
}

test('manage-database-servers tests the unsaved connection', function (bool $success, string $message) {
    $this->mock(DatabaseProvider::class)
        ->shouldReceive('testConnectionForServer')
        ->once()
        ->withArgs(fn (DatabaseServer $server) => ! $server->exists && $server->host === 'mysql.example.com' && $server->password === 'secret123')
        ->andReturn(['success' => $success, 'message' => $message, 'details' => ['ping_ms' => 12, 'output' => 'MySQL 8.4']]);

    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload())
        ->assertOk()
        ->assertJsonPath('success', $success)
        ->assertJsonPath('message', $message)
        ->assertJsonPath('details.pingMs', 12)
        ->assertJsonPath('details.output', 'MySQL 8.4')
        ->assertJsonPath('details.sshTunnel', false);
})->with([
    'success' => [true, 'Connection successful'],
    'failure' => [false, 'Connection refused'],
]);

test('without manage-database-servers, testing is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload())
        ->assertForbidden();
});

test('a new server needs its password to be tested', function () {
    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['password' => '', 'host' => '']))
        ->assertJsonValidationErrors(['password', 'host']);
});

test('an SSH tunnel that is on is validated before the test, one that is off is ignored', function () {
    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['ssh_enabled' => true, 'ssh_host' => 'bastion;evil', 'ssh_auth_type' => 'password']))
        ->assertJsonValidationErrors(['ssh_host', 'ssh_username', 'ssh_password']);

    $this->mock(DatabaseProvider::class)
        ->shouldReceive('testConnectionForServer')
        ->once()
        ->andReturn(['success' => true, 'message' => 'ok', 'details' => []]);

    $this->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['ssh_config_mode' => 'existing', 'ssh_config_id' => '01JDELETEDCONFIG0000000000']))
        ->assertJsonPath('success', true);
});

test('a path-based type needs a path before it is tested', function (string $type, string $message) {
    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['database_type' => $type, 'host' => 'fb.example.com', 'port' => 3050, 'database_paths' => ['  ']]))
        ->assertJsonValidationErrors(['database_paths' => $message]);
})->with([
    'sqlite' => ['sqlite', 'Add at least one SQLite database path before testing the connection.'],
    'firebird' => ['firebird', 'Add at least one Firebird database path before testing the connection.'],
]);

test('a path-based type is tested with its paths', function () {
    $this->mock(DatabaseProvider::class)
        ->shouldReceive('testConnectionForServer')
        ->once()
        ->withArgs(fn (DatabaseServer $server) => $server->pendingDatabaseNames === ['/data/app.sqlite'])
        ->andReturn(['success' => false, 'message' => 'File not found: /data/app.sqlite', 'details' => []]);

    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), ['database_type' => 'sqlite', 'database_paths' => ['/data/app.sqlite', '/data/app.sqlite']])
        ->assertJsonPath('success', false)
        ->assertJsonPath('message', 'File not found: /data/app.sqlite');
});

test('on the edit page a blank password is tested with the stored one', function () {
    $server = DatabaseServer::factory()->create(['password' => 'stored-secret']);
    $this->mock(DatabaseProvider::class)
        ->shouldReceive('testConnectionForServer')
        ->once()
        ->withArgs(fn (DatabaseServer $tested) => $tested->password === 'stored-secret')
        ->andReturn(['success' => true, 'message' => 'ok', 'details' => ['ssh_tunnel' => true, 'ssh_host' => 'bastion']]);

    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['server_id' => $server->id, 'password' => '']))
        ->assertJsonPath('details.sshTunnel', true)
        ->assertJsonPath('details.sshHost', 'bastion');
});

test('a stored password that cannot be decrypted is reported', function () {
    $server = DatabaseServer::factory()->create();
    DB::table('database_servers')->where('id', $server->id)->update(['password' => 'not-encrypted']);

    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['server_id' => $server->id, 'password' => '']))
        ->assertJsonPath('success', false)
        ->assertJsonPath('message', fn (string $message) => str_contains($message, 'APP_KEY'));
});

test('another organization\'s server cannot be tested with its secrets', function () {
    $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

    $this->actingAs(connectionTester())
        ->postJson(route('database-server-connection-tests.store'), connectionTestPayload(['server_id' => $server->id, 'password' => '']))
        ->assertNotFound();
});
