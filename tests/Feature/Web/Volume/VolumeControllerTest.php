<?php

use App\Actions\Volume\CreateVolumeAction;
use App\Actions\Volume\DeleteVolumeAction;
use App\Enums\Ability;
use App\Enums\VolumeType;
use App\Exceptions\Volume\VolumeFilesNotDeletedException;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\Snapshot;
use App\Models\User;
use App\Models\Volume;
use App\Services\Backup\BackupJobFactory;
use App\Services\Backup\Filesystems\FilesystemProvider;
use Inertia\Testing\AssertableInertia as Assert;

function volumeManager(): User
{
    return User::factory()->withAbilities([Ability::ManageVolumes->value])->create();
}

/**
 * A volume locked by a snapshot stored on it.
 */
function lockedVolume(): Volume
{
    $server = DatabaseServer::factory()->create(['database_names' => ['testdb']]);
    app(BackupJobFactory::class)->createSnapshots($server->backups->first(), 'manual');

    return $server->backups->first()->volumes->first();
}

dataset('volume types', [
    'local' => [VolumeType::LOCAL, ['path' => '/var/backups'], ['path' => '/new/path']],
    's3' => [VolumeType::S3, ['bucket' => 'my-backup-bucket', 'prefix' => 'backups/', 'region' => 'eu-west-1', 'access_key_id' => 'key-id', 'secret_access_key' => 'secret'], ['bucket' => 'new-bucket']],
    'sftp' => [VolumeType::SFTP, ['host' => 'sftp.example.com', 'port' => 22, 'username' => 'backup-user', 'password' => 'secret-password', 'root' => '/backups', 'timeout' => 10], ['host' => 'new-sftp.example.com']],
    'ftp' => [VolumeType::FTP, ['host' => 'ftp.example.com', 'port' => 21, 'username' => 'ftp-user', 'password' => 'ftp-password', 'root' => '/backups', 'ssl' => true, 'passive' => true, 'timeout' => 90], ['host' => 'new-ftp.example.com']],
    'smb' => [VolumeType::SMB, ['host' => 'fileserver.example.com', 'share' => 'backups', 'username' => 'smb-user', 'password' => 'smb-password', 'domain' => 'WORKGROUP', 'root' => '/databasement'], ['host' => 'new-fileserver.example.com']],
    'azure' => [VolumeType::AZURE, ['account_name' => 'mystorageaccount', 'account_key' => 'fake-key', 'container' => 'backups', 'prefix' => 'production/', 'endpoint_suffix' => 'core.windows.net', 'endpoint' => 'https://gateway.example.com/mystorageaccount'], ['container' => 'new-container']],
    'gdrive' => [VolumeType::GDRIVE, ['client_id' => 'client.apps.googleusercontent.com', 'client_secret' => 'fake-secret', 'refresh_token' => 'fake-token', 'folder_id' => 'folder-1'], ['folder_id' => 'new-folder-id']],
]);

describe('index', function () {
    test('any member lists the volumes with their config, usage and the snapshots deleted with them', function () {
        Volume::factory()->local()->create(['name' => 'Local Volume', 'config' => ['path' => '/var/backups']]);
        $server = DatabaseServer::factory()->create(['database_names' => ['testdb']]);
        $capped = $server->backups->first()->volumes->first();
        $capped->update(['name' => 'Capped', 'config' => [...$capped->config, 'max_storage_bytes' => 10 * (1024 ** 3)]]);
        Snapshot::factory()->forServer($server)->create(['file_size' => 3 * (1024 ** 3)]);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('volumes.index', ['sort' => 'name', 'direction' => 'asc']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('volume/index')
                ->where('can.create', false)
                ->where('filters.sort', ['column' => 'name', 'direction' => 'asc'])
                ->has('volumes.data', 2)
                ->where('volumes.data.0.name', 'Capped')
                ->where('volumes.data.0.usage', ['used' => '3 GB', 'limitGb' => '10', 'full' => false])
                ->where('volumes.data.0.exclusiveSnapshotsCount', 1)
                ->where('volumes.data.0.can', ['update' => false, 'delete' => false])
                ->where('volumes.data.1.configSummary', [['label' => 'Path', 'value' => '/var/backups']])
            );

        exportPageFixture($response);
    });

    test('a volume manager may add, edit and delete', function () {
        Volume::factory()->local()->create();

        $response = $this->actingAs(volumeManager())
            ->get(route('volumes.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.create', true)
                ->where('volumes.data.0.can', ['update' => true, 'delete' => true])
            );

        exportPageFixture($response, 'manager');
    });

    test('the search filters the volumes', function () {
        Volume::factory()->local()->create(['name' => 'Production Volume']);
        Volume::factory()->s3()->create(['name' => 'Development Volume']);

        $this->actingAs(User::factory()->create())
            ->get(route('volumes.index', ['search' => 'Production']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.values.search', 'Production')
                ->has('volumes.data', 1)
                ->where('volumes.data.0.name', 'Production Volume')
            );
    });

    test('an unknown sort column is rejected', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('volumes.index', ['sort' => 'config->password']))
            ->assertSessionHasErrors('sort');
    });

    test('another organization\'s volumes are not listed', function () {
        Volume::factory()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(User::factory()->create())
            ->get(route('volumes.index'))
            ->assertInertia(fn (Assert $page) => $page->has('volumes.data', 0));
    });
});

describe('create', function () {
    test('manage-volumes opens the form with every storage type', function () {
        $response = $this->actingAs(volumeManager())
            ->get(route('volumes.create'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('volume/create')
                ->has('types', count(VolumeType::cases()))
                ->where('types.0.value', 'local')
                ->where('types.0.defaults', ['path' => ''])
            );

        exportPageFixture($response);
    });

    test('without manage-volumes, the create form is forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageVolumes->value)->create())
            ->get(route('volumes.create'))
            ->assertForbidden();

        $this->post(route('volumes.store'), ['name' => 'X', 'type' => 'local', 'config' => ['path' => '/tmp']])
            ->assertForbidden();
    });

    test('creates a volume of each type, encrypting its secrets', function (VolumeType $type, array $config) {
        $this->actingAs(volumeManager())
            ->post(route('volumes.store'), ['name' => "{$type->label()} Storage", 'type' => $type->value, 'config' => $config])
            ->assertRedirect(route('volumes.index'))
            ->assertInertiaFlash('toast.type', 'success');

        $volume = Volume::where('name', "{$type->label()} Storage")->firstOrFail();

        foreach ($config as $field => $value) {
            expect($volume->getDecryptedConfig()[$field])->toBe($value);
        }

        foreach ($type->sensitiveFields() as $field) {
            expect($volume->config[$field])->not->toBe($config[$field]);
        }
    })->with('volume types');

    test('the storage limit in GB reaches the action in bytes, with the notify-only flag', function () {
        CreateVolumeAction::shouldRun()->once()->withArgs(fn (Organization $organization, VolumeType $type, string $name, array $config) => $type === VolumeType::LOCAL
            && $config === ['path' => '/var/backups', 'max_storage_bytes' => 10 * (1024 ** 3), 'max_storage_notify_only' => true]);

        $this->actingAs(volumeManager())
            ->post(route('volumes.store'), [
                'name' => 'Quota',
                'type' => 'local',
                'config' => ['path' => '/var/backups'],
                'max_storage_gb' => '10',
                'storage_limit_notify_only' => true,
            ]);
    });

    test('the type\'s own fields are required and names are unique in the organization', function () {
        Volume::factory()->local()->create(['name' => 'Taken']);

        $this->actingAs(volumeManager())
            ->post(route('volumes.store'), ['name' => 'Taken', 'type' => 's3', 'config' => ['region' => 'eu-west-1']])
            ->assertSessionHasErrors(['name', 'config.bucket']);
    });

    test('the demo user can open the form but saving only shows the demo notice', function () {
        $demo = User::factory()->create(['email' => User::DEMO_EMAIL]);
        config(['app.demo_mode' => true]);

        $this->actingAs($demo)->get(route('volumes.create'))->assertOk();

        $this->from(route('volumes.create'))
            ->post(route('volumes.store'), ['name' => 'Demo', 'type' => 'local', 'config' => ['path' => '/tmp']])
            ->assertRedirect(route('volumes.create'))
            ->assertSessionHas('demo_notice')
            ->assertInertiaFlash('toast.type', 'warning');

        expect(Volume::where('name', 'Demo')->exists())->toBeFalse();
    });
});

describe('edit', function () {
    test('the form starts from the volume with its secrets blanked', function () {
        $volume = Volume::factory()->sftp()->create(['config' => [...VolumeType::SFTP->encryptSensitiveFields(['host' => 'h', 'port' => 22, 'username' => 'u', 'password' => 'stored', 'root' => '/']), 'max_storage_bytes' => 5 * (1024 ** 3)]]);

        $response = $this->actingAs(volumeManager())
            ->get(route('volumes.edit', $volume))
            ->assertInertia(fn (Assert $page) => $page
                ->component('volume/edit')
                ->where('volume.type', 'sftp')
                ->where('volume.config.password', '')
                ->where('volume.config.host', 'h')
                ->where('volume.maxStorageGb', '5')
                ->where('volume.locked', false)
                ->missing('volume.config.max_storage_bytes')
            );

        exportPageFixture($response);
    });

    test('without manage-volumes, editing is forbidden', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageVolumes->value)->create())
            ->get(route('volumes.edit', $volume))
            ->assertForbidden();

        $this->put(route('volumes.update', $volume), ['name' => 'X', 'config' => ['path' => '/tmp']])
            ->assertForbidden();
    });

    test('another organization\'s volume is not found', function () {
        $volume = Volume::factory()->local()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(volumeManager())
            ->get(route('volumes.edit', $volume))
            ->assertNotFound();
    });

    test('updates each type\'s config', function (VolumeType $type, array $config, array $update) {
        $volume = Volume::factory()->{$type->value}()->create();
        $current = $type->maskSensitiveFields($volume->getDecryptedConfig());

        $this->actingAs(volumeManager())
            ->put(route('volumes.update', $volume), ['name' => $volume->name, 'config' => [...$current, ...$update]])
            ->assertRedirect(route('volumes.index'));

        foreach ($update as $field => $value) {
            expect($volume->refresh()->getDecryptedConfig()[$field])->toBe($value);
        }
    })->with('volume types');

    test('a blank secret keeps the stored one', function () {
        $volume = Volume::factory()->sftp()->create();
        $password = $volume->getDecryptedConfig()['password'];

        $this->actingAs(volumeManager())
            ->put(route('volumes.update', $volume), [
                'name' => $volume->name,
                'config' => [...VolumeType::SFTP->maskSensitiveFields($volume->getDecryptedConfig()), 'host' => 'updated.example.com'],
            ])
            ->assertRedirect(route('volumes.index'));

        expect($volume->refresh()->getDecryptedConfig())
            ->host->toBe('updated.example.com')
            ->password->toBe($password);
    });

    test('clearing the storage limit drops it with its notify-only flag', function () {
        $volume = Volume::factory()->local()->create(['config' => ['path' => '/var/backups', 'max_storage_bytes' => 1024, 'max_storage_notify_only' => true]]);

        $this->actingAs(volumeManager())
            ->put(route('volumes.update', $volume), ['name' => $volume->name, 'config' => ['path' => '/var/backups'], 'max_storage_gb' => '']);

        expect($volume->refresh()->config)->toBe(['path' => '/var/backups']);
    });

    test('a volume holding snapshots keeps its location but takes a new name and limit', function () {
        $volume = lockedVolume();
        $path = $volume->config['path'];

        $this->actingAs(volumeManager())
            ->get(route('volumes.edit', $volume))
            ->assertInertia(fn (Assert $page) => $page->where('volume.locked', true));

        $this->put(route('volumes.update', $volume), ['name' => 'Renamed', 'config' => ['path' => '/elsewhere'], 'max_storage_gb' => '5'])
            ->assertRedirect(route('volumes.index'));

        $volume->refresh();
        expect($volume->name)->toBe('Renamed')
            ->and($volume->config['path'])->toBe($path)
            ->and($volume->maxStorageBytes())->toBe(5 * (1024 ** 3));
    });

    test('new credentials on a locked volume are saved only if they connect', function () {
        $volume = Volume::factory()->sftp()->create([
            'config' => VolumeType::SFTP->encryptSensitiveFields(['host' => 'sftp.example.com', 'port' => 22, 'username' => 'backup', 'password' => 'stored-secret', 'root' => '/backups']),
        ]);
        Snapshot::factory()->onVolumes($volume)->withFile()->create();
        $this->mock(FilesystemProvider::class)
            ->shouldReceive('getForVolume')
            ->andReturnUsing(fn (Volume $tested) => $tested->config['password'] === 'rotated-secret'
                ? new League\Flysystem\Filesystem(new League\Flysystem\Local\LocalFilesystemAdapter(sys_get_temp_dir()))
                : throw new RuntimeException('Authentication failed'));

        $this->actingAs(volumeManager())
            ->put(route('volumes.update', $volume), ['name' => $volume->name, 'config' => ['password' => 'wrong-secret']])
            ->assertSessionHasErrors(['config' => 'The new credentials could not connect to the volume: Authentication failed']);

        $this->put(route('volumes.update', $volume), ['name' => $volume->name, 'config' => ['password' => 'rotated-secret']])
            ->assertRedirect(route('volumes.index'));

        expect($volume->fresh()->getDecryptedConfig()['password'])->toBe('rotated-secret');
    });

    test('the demo user saving an edit only gets the demo notice', function () {
        $volume = Volume::factory()->local()->create(['name' => 'Original']);
        config(['app.demo_mode' => true]);

        $this->actingAs(User::factory()->create(['email' => User::DEMO_EMAIL]))
            ->put(route('volumes.update', $volume), ['name' => 'Changed', 'config' => ['path' => '/tmp']])
            ->assertSessionHas('demo_notice');

        expect($volume->refresh()->name)->toBe('Original');
    });
});

describe('destroy', function () {
    test('manage-volumes deletes a volume', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(volumeManager())
            ->delete(route('volumes.destroy', $volume))
            ->assertRedirect()
            ->assertInertiaFlash('toast.type', 'success');

        expect(Volume::find($volume->id))->toBeNull();
    });

    test('the keep files choice reaches the deletion', function () {
        $volume = Volume::factory()->local()->create();
        DeleteVolumeAction::shouldRun()->once()->withArgs(fn (Volume $deleted, bool $keepFiles) => $deleted->is($volume) && $keepFiles);

        $this->actingAs(volumeManager())->delete(route('volumes.destroy', $volume), ['keep_files' => true]);
    });

    test('a volume whose files cannot be deleted is kept and reported', function () {
        $volume = Volume::factory()->local()->create();
        DeleteVolumeAction::shouldRun()->andThrow(new VolumeFilesNotDeletedException($volume, ['Volume unreachable']));

        $this->actingAs(volumeManager())
            ->delete(route('volumes.destroy', $volume))
            ->assertRedirect()
            ->assertInertiaFlash('toast.type', 'error');
    });

    test('without manage-volumes, deleting is forbidden', function () {
        $volume = Volume::factory()->local()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageVolumes->value)->create())
            ->delete(route('volumes.destroy', $volume))
            ->assertForbidden();

        expect(Volume::find($volume->id))->not->toBeNull();
    });

    test('another organization\'s volume cannot be deleted', function () {
        $volume = Volume::factory()->local()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(volumeManager())
            ->delete(route('volumes.destroy', $volume))
            ->assertNotFound();

        expect(Volume::withoutGlobalScopes()->find($volume->id))->not->toBeNull();
    });
});
