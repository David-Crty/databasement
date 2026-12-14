<?php

use App\Actions\Backup\TriggerBackupAction;
use App\Actions\Backup\TriggerBackupsAction;
use App\Enums\Ability;
use App\Enums\BackupDiscoveryState;
use App\Jobs\ProcessBackupJob;
use App\Models\Backup;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Snapshot;
use App\Models\User;
use App\Services\Backup\DTO\TriggerBackupResult;
use App\Services\Backup\DTO\TriggerBackupsResult;
use Illuminate\Support\Facades\Queue;
use Inertia\Support\SessionKey;

beforeEach(function () {
    Queue::fake();
});

function flashedToastDescription(): string
{
    return (string) data_get(session(SessionKey::FLASH_DATA), 'toast.description');
}

function backupRunner(): User
{
    return User::factory()->withAbilities([Ability::RunBackups->value])->create();
}

/**
 * A server with two backup configurations, each of one database.
 */
function serverWithTwoBackups(): DatabaseServer
{
    $server = DatabaseServer::factory()->create(['database_names' => ['mydb']]);
    Backup::factory()->selected(['other_db'])->for($server)->create();

    return $server->fresh();
}

test('run-backups allows backing up every configuration of a server', function () {
    $server = serverWithTwoBackups();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server))
        ->assertRedirect()
        ->assertInertiaFlash('toast.type', 'success')
        ->assertInertiaFlash('toast.message', 'All backups started successfully!');

    Queue::assertPushed(ProcessBackupJob::class, 2);
    expect(Snapshot::pluck('backup_id')->sort()->values()->all())->toBe($server->backups->pluck('id')->sort()->values()->all());
});

test('without run-backups, backing up is forbidden', function () {
    $server = serverWithTwoBackups();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::RunBackups->value)->create())
        ->post(route('database-servers.backups.store', $server))
        ->assertForbidden();

    Queue::assertNothingPushed();
});

test('one configuration is backed up on its own', function () {
    $server = serverWithTwoBackups();
    $backup = $server->backups->last();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['backup_id' => $backup->id])
        ->assertInertiaFlash('toast.message', 'Backup started successfully!')
        ->assertInertiaFlash('toast.description', $backup->getDisplayLabel());

    expect(Snapshot::sole()->backup_id)->toBe($backup->id);
});

test('a configuration of another server is rejected', function () {
    $server = serverWithTwoBackups();
    $foreign = DatabaseServer::factory()->create()->backups->first();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['backup_id' => $foreign->id])
        ->assertSessionHasErrors('backup_id');

    Queue::assertNothingPushed();
});

test('one configuration and picked databases cannot be asked together', function () {
    $server = serverWithTwoBackups();
    [$first, $second] = $server->backups->all();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['backup_id' => $first->id, 'databases' => [$second->id => ['other_db']]])
        ->assertSessionHasErrors('backup_id');

    Queue::assertNothingPushed();
});

test('a path picked on a path-based server may be as long as the configuration allows', function () {
    $path = '/data/'.str_repeat('a', 300).'.sqlite';
    $server = DatabaseServer::factory()->sqlite()->withoutBackups()->create();
    $backup = Backup::factory()->for($server)->create(['database_names' => [$path]]);

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['databases' => [$backup->id => [$path]]])
        ->assertSessionHasNoErrors();
});

test('one configuration that cannot start says why', function () {
    $server = DatabaseServer::factory()->create(['backups_enabled' => false]);

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['backup_id' => $server->backups->first()->id])
        ->assertInertiaFlash('toast.type', 'error')
        ->assertInertiaFlash('toast.message', 'Backups are disabled for this database server.');
});

test('only the databases picked per configuration are backed up', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    $backup = Backup::factory()->for($server)->selected(['app', 'users', 'orders'])->create();
    $other = Backup::factory()->for($server)->selected(['logs'])->create();

    TriggerBackupsAction::shouldRun()->once()
        ->withArgs(fn ($backups, ?int $userId, array $databaseNames) => collect($backups)->pluck('id')->all() === [$backup->id]
            && $databaseNames === [$backup->id => ['users']])
        ->andReturn(new TriggerBackupsResult([]));

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['databases' => [$backup->id => ['users'], $other->id => []]])
        ->assertRedirect();
});

test('picking databases backs up just those', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    $backup = Backup::factory()->for($server)->selected(['app', 'users', 'orders'])->create();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['databases' => [$backup->id => ['users']]])
        ->assertInertiaFlash('toast.message', 'All backups started successfully!');

    expect(Snapshot::sole()->database_name)->toBe('users');
    Queue::assertPushed(ProcessBackupJob::class, 1);
});

test('picking no database starts nothing', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    $backup = Backup::factory()->for($server)->selected(['app'])->create();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['databases' => [$backup->id => []]])
        ->assertSessionHasErrors(['databases' => 'Select at least one database to back up.']);

    Queue::assertNothingPushed();
});

test('databases cannot be picked on a Redis server', function () {
    $server = DatabaseServer::factory()->redis()->create();

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server), ['databases' => [$server->backups->first()->id => ['0']]])
        ->assertForbidden();
});

test('the toast says which backups wait for their agent to list the databases', function () {
    $server = serverWithTwoBackups();
    TriggerBackupAction::shouldRun()->twice()->andReturnValues([
        new TriggerBackupResult([], BackupDiscoveryState::Dispatched),
        new TriggerBackupResult([new Snapshot], BackupDiscoveryState::NotNeeded),
    ]);

    $response = $this->actingAs(backupRunner())->post(route('database-servers.backups.store', $server));

    $response->assertInertiaFlash('toast.message', 'Database discovery dispatched to agent. Backups will start once databases are discovered.');
    expect(flashedToastDescription())->toStartWith('⏳ ')->toContain("\n✓ ");
});

test('the toast counts a backup waiting for its agent apart from the started ones and says why one failed', function () {
    $server = serverWithTwoBackups();
    TriggerBackupAction::shouldRun()->twice()->andReturnUsing(
        fn () => new TriggerBackupResult([], BackupDiscoveryState::Dispatched),
        fn () => throw new RuntimeException('Volume is full'),
    );

    $response = $this->actingAs(backupRunner())->post(route('database-servers.backups.store', $server));

    $response->assertInertiaFlash('toast.type', 'warning')
        ->assertInertiaFlash('toast.message', '0 backups started, 1 waiting for database discovery, 1 failed');
    expect(flashedToastDescription())->toStartWith('⏳ ')->toEndWith(': Volume is full');
});

test('the demo user may back up', function () {
    config(['app.demo_mode' => true]);
    $demo = User::factory()->withAbilities([])->create(['email' => User::DEMO_EMAIL]);
    $server = DatabaseServer::factory()->create(['database_names' => ['testdb']]);

    $this->actingAs($demo)
        ->post(route('database-servers.backups.store', $server))
        ->assertInertiaFlash('toast.type', 'success');

    Queue::assertPushed(ProcessBackupJob::class, 1);
});

test('another organization\'s server cannot be backed up', function () {
    $server = DatabaseServer::factory()->create(['organization_id' => Organization::factory()->create()->id]);

    $this->actingAs(backupRunner())
        ->post(route('database-servers.backups.store', $server))
        ->assertNotFound();

    Queue::assertNothingPushed();
});
