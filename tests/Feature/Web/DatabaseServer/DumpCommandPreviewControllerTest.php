<?php

use App\Enums\Ability;
use App\Models\User;
use App\Services\Backup\Databases\DatabaseProvider;

function previewUser(): User
{
    return User::factory()->withAbilities([Ability::ManageDatabaseServers->value])->create();
}

test('the preview shows the type\'s options', function (array $payload, string $expected) {
    $this->actingAs(previewUser())
        ->postJson(route('dump-command-previews.store'), $payload)
        ->assertOk()
        ->assertJsonPath('command', fn (string $command) => str_contains($command, $expected));
})->with([
    'Redis TLS' => [['database_type' => 'redis', 'ssl_enabled' => true], '--tls --insecure'],
    'dump flags' => [['database_type' => 'postgres', 'dump_flags' => '--no-comments'], '--no-comments'],
    'PostgreSQL custom format' => [['database_type' => 'postgres', 'dump_format' => 'custom'], '--format=custom'],
]);

test('the MongoDB preview masks the password in the URI', function () {
    $this->actingAs(previewUser())
        ->postJson(route('dump-command-previews.store'), ['database_type' => 'mongodb'])
        ->assertJsonPath('command', fn (string $command) => str_contains($command, 'mongodb://user:***@hostname')
            && ! str_contains($command, '%2A') && ! str_contains($command, '********'));
});

test('SQLite has no dump command to preview', function () {
    $this->actingAs(previewUser())
        ->postJson(route('dump-command-previews.store'), ['database_type' => 'sqlite'])
        ->assertJsonPath('command', '');
});

test('the MySQL preview names the client the server needs', function (?string $version, string $binary) {
    $provider = Mockery::mock(DatabaseProvider::class)->makePartial();
    $provider->shouldReceive('serverVersionForServer')->once()->andReturn($version);
    app()->instance(DatabaseProvider::class, $provider);
    $payload = ['database_type' => 'mysql', 'host' => 'db.local', 'username' => 'root', 'password' => 'secret'];

    $this->actingAs(previewUser())
        ->postJson(route('dump-command-previews.store'), $payload)
        ->assertJsonPath('command', fn (string $command) => str_starts_with($command, $binary));

    // The probed version is reused while the connection stays the same.
    $this->postJson(route('dump-command-previews.store'), [...$payload, 'dump_flags' => '--verbose'])->assertOk();
})->with([
    'MySQL' => ['8.4.11', '/opt/mysql-client/bin/mysqldump '],
    'unreachable server' => [null, 'mariadb-dump '],
]);

test('without manage-database-servers, the preview is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageDatabaseServers->value)->create())
        ->postJson(route('dump-command-previews.store'), ['database_type' => 'mysql'])
        ->assertForbidden();
});
