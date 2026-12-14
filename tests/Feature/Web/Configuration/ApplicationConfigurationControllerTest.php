<?php

use App\Enums\Ability;
use App\Facades\AppConfig;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('the configuration route redirects to the application tab', function () {
    $this->actingAs(User::factory()->create())
        ->get('/configuration')
        ->assertRedirect(route('configuration.application'));
});

test('a super admin sees the environment and may change the Adminer switch', function () {
    $response = $this->actingAs(User::factory()->superAdmin()->create())
        ->get(route('configuration.application'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('configuration/application')
            ->where('environment.0.env', 'APP_DEBUG')
            ->where('environment.1.env', 'APP_DISPLAY_TIMEZONE')
            ->where('environment.2.env', 'TRUSTED_PROXIES')
            ->where('environment.3.env', 'TLS_VERIFY')
            ->where('environment.4.env', 'TLS_CA_BUNDLE')
            ->where('settings.adminerEnabled', true)
            ->where('can.manage', true)
        );

    exportPageFixture($response);
});

test('every member may view the application settings, read-only', function () {
    $response = $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
        ->get(route('configuration.application'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('can.manage', false)->has('environment', 5));

    exportPageFixture($response, 'read-only');
});

test('a super admin can turn the Adminer switch off', function () {
    $this->actingAs(User::factory()->superAdmin()->create())
        ->put(route('configuration.application.update'), ['adminer_enabled' => false])
        ->assertRedirect()
        ->assertInertiaFlash('toast.type', 'success');

    expect((bool) AppConfig::get('app.adminer_enabled'))->toBeFalse();
});

test('a non-super-admin cannot change the application settings, whatever their abilities', function () {
    $this->actingAs(User::factory()->withAbilities(array_map(fn (Ability $ability) => $ability->value, Ability::cases()))->create())
        ->put(route('configuration.application.update'), ['adminer_enabled' => false])
        ->assertForbidden();

    expect((bool) AppConfig::get('app.adminer_enabled'))->toBeTrue();
});
