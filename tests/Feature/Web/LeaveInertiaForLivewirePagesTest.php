<?php

use App\Models\User;
use App\Models\Volume;

test('an Inertia visit redirected to a Livewire page becomes a full page load', function () {
    $volume = Volume::factory()->local()->create();

    // Deleting answers with back(); "back" here is the Livewire server list.
    $this->actingAs(User::factory()->superAdmin()->create())
        ->from(route('database-servers.create'))
        ->delete(route('volumes.destroy', $volume), [], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('database-servers.create'));
});

test('a redirect to an Inertia page stays an Inertia redirect', function () {
    $volume = Volume::factory()->local()->create();

    $this->actingAs(User::factory()->superAdmin()->create())
        ->from(route('volumes.index'))
        ->delete(route('volumes.destroy', $volume), [], ['X-Inertia' => 'true'])
        ->assertRedirect(route('volumes.index'));
});
