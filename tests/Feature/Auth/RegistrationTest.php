<?php

use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;

// First user registration (allowed)
test('first user can register as admin', function () {
    $response = $this->post(route('register.store'), [
        'name' => 'John Doe',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('dashboard', absolute: false));

    $this->assertAuthenticated();

    // First user should be super admin
    $user = auth()->user();
    expect($user->super_admin)->toBeTrue()
        ->and($user->roleNameIn(\App\Models\Organization::default()))->toBe('admin');
});

test('first user can create demo backup during registration', function () {
    app(CurrentOrganization::class)->reset();

    $this->post(route('register.store'), [
        'name' => 'John Doe',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
        'create_demo_backup' => '1',
    ])->assertSessionHasNoErrors();

    $server = DatabaseServer::sole();
    expect($server->organization_id)->toBe(Organization::default()->id)
        ->and($server->backups()->sole()->volumes()->sole()->organization_id)->toBe(Organization::default()->id);
});

test('registration validation errors come back per field', function () {
    $this->from(route('register'))
        ->post(route('register.store'), [
            'name' => 'Jane Doe',
            'email' => 'not-an-email',
            'password' => 'short',
            'password_confirmation' => 'mismatch',
        ])
        ->assertRedirect(route('register'))
        ->assertSessionHasErrors([
            'email' => 'The email field must be a valid email address.',
            'password' => 'The password field must be at least 8 characters.',
        ]);

    $this->assertGuest();
});

// Registration closed after first user (blocked)
test('registration POST returns 403 when users exist', function () {
    User::factory()->create();

    $response = $this->post(route('register.store'), [
        'name' => 'Second User',
        'email' => 'second@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $response->assertForbidden();
    $this->assertGuest();

    // User should not have been created
    $this->assertDatabaseMissing('users', [
        'email' => 'second@example.com',
    ]);
});
