<?php

use App\Actions\DatabaseServer\UpdateDatabaseServerAction;
use App\Models\DatabaseServer;
use Illuminate\Support\Facades\DB;

test('a blank password keeps the stored one', function () {
    $server = DatabaseServer::factory()->create(['password' => 'stored']);

    UpdateDatabaseServerAction::run($server, ['name' => 'Renamed', 'database_type' => $server->database_type->value, 'password' => '']);

    expect($server->fresh())->name->toBe('Renamed')
        ->and($server->fresh()->getDecryptedPassword())->toBe('stored');
});

test('backups stay disabled when the change does not mention them', function () {
    $server = DatabaseServer::factory()->create(['backups_enabled' => false]);

    UpdateDatabaseServerAction::run($server, ['name' => 'Renamed', 'database_type' => $server->database_type->value]);

    expect($server->fresh()->backups_enabled)->toBeFalse();
});

test('it leaves the backups and notification channels alone unless given', function () {
    $server = DatabaseServer::factory()->create();
    $backupIds = $server->backups()->pluck('id')->all();

    UpdateDatabaseServerAction::run($server, ['name' => 'Renamed', 'database_type' => $server->database_type->value]);

    expect($server->backups()->pluck('id')->all())->toBe($backupIds);
});

test('a stored password the application key cannot decrypt is cleared', function () {
    $server = DatabaseServer::factory()->create();
    DB::table('database_servers')->where('id', $server->id)->update(['password' => 'not-encrypted']);

    UpdateDatabaseServerAction::run($server->fresh(), ['name' => 'Renamed', 'database_type' => $server->database_type->value, 'password' => '']);

    expect($server->fresh()->getDecryptedPassword())->toBe('');
});

test('a missing port keeps the stored one', function () {
    $server = DatabaseServer::factory()->create(['database_type' => 'mongodb', 'port' => 27017]);

    UpdateDatabaseServerAction::run($server, ['name' => 'Atlas', 'database_type' => 'mongodb', 'port' => null, 'srv_enabled' => true]);

    expect($server->fresh()->port)->toBe(27017);
});
