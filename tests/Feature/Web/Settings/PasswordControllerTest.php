<?php

use App\Models\OAuthIdentity;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

describe('edit', function () {
    test('a user with a password opens the page', function () {
        $response = $this->actingAs(User::factory()->create())
            ->get(route('user-password.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('settings/password'));

        exportPageFixture($response);
    });

    test('an OAuth user has no password to change', function () {
        $user = User::factory()->create(['password' => null]);
        OAuthIdentity::create(['user_id' => $user->id, 'provider' => 'github', 'provider_user_id' => 'gh-123', 'email' => $user->email]);

        $this->actingAs($user)
            ->get(route('user-password.edit'))
            ->assertForbidden();
    });
});

describe('update (Fortify)', function () {
    test('changes the password', function () {
        $user = User::factory()->create(['password' => Hash::make('password')]);

        $this->actingAs($user)
            ->from(route('user-password.edit'))
            ->put(route('user-password.update'), [
                'current_password' => 'password',
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('user-password.edit'))
            ->assertInertiaFlash('toast.type', 'success');

        expect(Hash::check('new-password', $user->refresh()->password))->toBeTrue();
    });

    test('the current password must be right', function () {
        $user = User::factory()->create(['password' => Hash::make('password')]);

        $this->actingAs($user)
            ->put(route('user-password.update'), [
                'current_password' => 'wrong-password',
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ])
            ->assertSessionHasErrors('current_password');

        expect(Hash::check('password', $user->refresh()->password))->toBeTrue();
    });
});

describe('demo mode', function () {
    test('the demo user can neither open the page nor change the shared password', function () {
        config(['app.demo_mode' => true]);
        $demoUser = User::factory()->create(['email' => User::DEMO_EMAIL]);

        $this->actingAs($demoUser)
            ->get(route('user-password.edit'))
            ->assertForbidden();

        $this->put(route('user-password.update'), [
            'current_password' => 'password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ])->assertForbidden();

        expect(Hash::check('password', $demoUser->refresh()->password))->toBeTrue();
    });
});
