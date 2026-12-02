<?php

use App\Models\OAuthIdentity;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function oauthUser(array $attributes = []): User
{
    $user = User::factory()->create(['password' => null, ...$attributes]);
    OAuthIdentity::create([
        'user_id' => $user->id,
        'provider' => 'github',
        'provider_user_id' => 'gh-123',
        'email' => $user->email,
    ]);

    return $user;
}

describe('edit', function () {
    test('a user edits their own name and email', function () {
        $user = User::factory()->create(['name' => 'Jane Doe']);

        $response = $this->actingAs($user)
            ->get(route('profile.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/profile')
                ->where('auth.user.name', 'Jane Doe')
                ->where('auth.user.isOAuth', false)
            );

        exportPageFixture($response);
    });

    test('an OAuth user is told the identity provider owns their email', function () {
        $response = $this->actingAs(oauthUser())
            ->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->where('auth.user.isOAuth', true));

        exportPageFixture($response, 'oauth');
    });
});

describe('update (Fortify)', function () {
    test('updates the name and email', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->from(route('profile.edit'))
            ->put(route('user-profile-information.update'), ['name' => 'Test User', 'email' => 'Test@Example.com'])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile.edit'))
            ->assertInertiaFlash('toast.type', 'success');

        expect($user->fresh())
            ->name->toBe('Test User')
            ->email->toBe('test@example.com');
    });

    test('an email already taken is rejected', function () {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->actingAs(User::factory()->create())
            ->put(route('user-profile-information.update'), ['name' => 'Test User', 'email' => 'taken@example.com'])
            ->assertSessionHasErrors('email');
    });

    test('an OAuth user changes their name but not their email', function () {
        $user = oauthUser(['name' => 'OAuth User', 'email' => 'oauth@example.com']);

        $this->actingAs($user)
            ->put(route('user-profile-information.update'), ['name' => 'Updated Name', 'email' => 'hacked@example.com'])
            ->assertSessionHasNoErrors();

        expect($user->fresh())
            ->name->toBe('Updated Name')
            ->email->toBe('oauth@example.com');
    });
});

describe('destroy', function () {
    test('deletes the account after the password, signs out and lands on the login page', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('login'))
            ->assertSessionHas('status', __('Your account has been deleted.'));

        expect($user->fresh())->toBeNull();
        $this->assertGuest();
    });

    test('a wrong password keeps the account', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'wrong-password'])
            ->assertSessionHasErrors('password');

        expect($user->fresh())->not->toBeNull();
        $this->assertAuthenticated();
    });

    test('an OAuth user deletes their account without a password', function () {
        $user = oauthUser();

        $this->actingAs($user)
            ->delete(route('profile.destroy'))
            ->assertRedirect(route('login'));

        expect($user->fresh())->toBeNull();
        $this->assertGuest();
    });
});

describe('demo mode', function () {
    beforeEach(function () {
        config(['app.demo_mode' => true]);
        $this->demoUser = User::factory()->create(['email' => User::DEMO_EMAIL]);
    });

    test('the demo user cannot open the profile page', function () {
        $this->actingAs($this->demoUser)
            ->get(route('profile.edit'))
            ->assertForbidden();
    });

    test('the demo user cannot change the shared profile nor delete it', function () {
        $this->actingAs($this->demoUser)
            ->put(route('user-profile-information.update'), ['name' => 'Hacked', 'email' => 'hacked@example.com'])
            ->assertForbidden();

        $this->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertForbidden();

        expect($this->demoUser->fresh())->email->toBe(User::DEMO_EMAIL);
    });
});
