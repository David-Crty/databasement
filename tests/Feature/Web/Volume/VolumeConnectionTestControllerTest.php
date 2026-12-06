<?php

use App\Enums\Ability;
use App\Models\Organization;
use App\Models\User;
use App\Models\Volume;
use App\Services\Backup\Filesystems\FilesystemProvider;
use Illuminate\Support\Facades\Crypt;

test('manage-volumes tests a new local volume', function () {
    $path = sys_get_temp_dir().'/volume-test-'.uniqid();
    mkdir($path, 0755, true);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageVolumes->value])->create())
        ->postJson(route('volume-connection-tests.store'), ['type' => 'local', 'config' => ['path' => $path]])
        ->assertOk()
        ->assertJson(['success' => true, 'message' => 'Connection successful!']);
});

test('without manage-volumes, testing is forbidden', function () {
    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageVolumes->value)->create())
        ->postJson(route('volume-connection-tests.store'), ['type' => 'local', 'config' => ['path' => '/tmp']])
        ->assertForbidden();
});

test('missing fields of the type are a validation error', function () {
    $this->actingAs(User::factory()->withAbilities([Ability::ManageVolumes->value])->create())
        ->postJson(route('volume-connection-tests.store'), ['type' => 's3', 'config' => []])
        ->assertJsonValidationErrors(['config.bucket', 'config.region']);
});

test('on the edit page a blank secret is tested with the stored one', function () {
    $volume = Volume::factory()->sftp()->create([
        'config' => ['host' => 'localhost', 'port' => 22, 'username' => 'u', 'password' => Crypt::encryptString('secret-password'), 'root' => '/uploads'],
    ]);
    $this->mock(FilesystemProvider::class)
        ->shouldReceive('getForVolume')
        ->once()
        ->withArgs(fn (Volume $tested) => $tested->config['password'] === 'secret-password')
        ->andReturn(new League\Flysystem\Filesystem(new League\Flysystem\Local\LocalFilesystemAdapter(sys_get_temp_dir())));

    $this->actingAs(User::factory()->withAbilities([Ability::ManageVolumes->value])->create())
        ->postJson(route('volume-connection-tests.store'), [
            'volume_id' => $volume->id,
            'config' => ['host' => 'localhost', 'port' => 22, 'username' => 'u', 'password' => '', 'root' => '/uploads'],
        ])
        ->assertJson(['success' => true]);
});

test('a blank secret is never sent to another host', function () {
    $volume = Volume::factory()->sftp()->create([
        'config' => ['host' => 'localhost', 'port' => 22, 'username' => 'u', 'password' => Crypt::encryptString('secret-password'), 'root' => '/uploads'],
    ]);
    $this->mock(FilesystemProvider::class)->shouldNotReceive('getForVolume');

    $this->actingAs(User::factory()->withAbilities([Ability::ManageVolumes->value])->create())
        ->postJson(route('volume-connection-tests.store'), [
            'volume_id' => $volume->id,
            'config' => ['host' => 'attacker.example.com', 'port' => 22, 'username' => 'u', 'password' => '', 'root' => '/uploads'],
        ])
        ->assertJsonValidationErrors(['config.password']);
});

test('another organization\'s volume cannot be tested with its secrets', function () {
    $volume = Volume::factory()->sftp()->create(['organization_id' => Organization::factory()->create()->id]);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageVolumes->value])->create())
        ->postJson(route('volume-connection-tests.store'), ['volume_id' => $volume->id, 'config' => []])
        ->assertNotFound();
});
