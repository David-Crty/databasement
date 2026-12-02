<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

/**
 * The pages FortifyServiceProvider renders for Fortify's routes. What Fortify
 * does with the forms is tested in tests/Feature/Auth.
 */
describe('login', function () {
    test('renders the password form', function () {
        User::factory()->create();

        $response = $this->get(route('login'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/login')
                ->where('oauthOnly', false)
                ->where('providers', [])
                ->where('canResetPassword', true)
                ->where('demoCredentials', null)
            );

        exportPageFixture($response);
    });

    test('lists each enabled OAuth provider with its redirect route', function (string $provider, string $label) {
        User::factory()->create();
        config()->set("oauth.providers.{$provider}.enabled", true);

        $this->get(route('login'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('providers', [['key' => $provider, 'label' => $label, 'url' => route('oauth.redirect', $provider)]])
            );
    })->with([
        'google' => ['google', 'Google'],
        'github' => ['github', 'GitHub'],
        'gitlab' => ['gitlab', 'GitLab'],
        'oidc' => ['oidc', 'SSO'],
    ]);

    test('in OAuth-only mode, offers the providers instead of the password form', function () {
        User::factory()->create();
        config()->set('oauth.only_mode', true);
        config()->set('oauth.providers.github.enabled', true);

        $response = $this->get(route('login'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('oauthOnly', true)
                ->has('providers', 1)
            );

        exportPageFixture($response, 'oauth-only');
    });

    test('in demo mode, the credentials come pre-filled', function () {
        User::factory()->create();
        config(['app.demo_mode' => true, 'app.demo_user_password' => 'demo-password']);

        $this->get(route('login'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('demoCredentials', ['email' => User::DEMO_EMAIL, 'password' => 'demo-password'])
            );
    });

    test('shows the error a redirect flashed', function () {
        User::factory()->create();

        $this->withSession(['error' => 'Please complete your registration first.'])
            ->get(route('login'))
            ->assertInertia(fn (Assert $page) => $page->where('error', 'Please complete your registration first.'));
    });

    test('sends the first visitor to registration', function () {
        config(['app.demo_mode' => false]);

        $this->get(route('login'))->assertRedirect(route('register'));
    });
});

describe('register', function () {
    test('renders for the first user only', function () {
        $response = $this->get(route('register'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('auth/register'));

        exportPageFixture($response);

        User::factory()->create();
        $this->get(route('register'))->assertStatus(401);
    });
});

describe('password reset', function () {
    test('renders the request form with the status of the last request', function () {
        $response = $this->withSession(['status' => 'We have emailed your password reset link.'])
            ->get(route('password.request'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/forgot-password')
                ->where('status', 'We have emailed your password reset link.')
            );

        exportPageFixture($response);
    });

    test('renders the reset form with the token and email of the link', function () {
        $user = User::factory()->create();
        $this->post(route('password.email'), ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user) {
            $response = $this->get(route('password.reset', ['token' => $notification->token, 'email' => $user->email]))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('auth/reset-password')
                    ->where('token', $notification->token)
                    ->where('email', $user->email)
                );

            exportPageFixture($response);

            return true;
        });
    });

    test('is not found in OAuth-only mode', function () {
        User::factory()->create();
        config()->set('oauth.only_mode', true);

        $this->get(route('password.request'))->assertNotFound();
        $this->get(route('password.reset', 'token'))->assertNotFound();
    });
});

describe('password confirmation', function () {
    test('renders for a user with a password', function () {
        $response = $this->actingAs(User::factory()->create())
            ->get(route('password.confirm'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('auth/confirm-password')->where('status', null));

        exportPageFixture($response);
    });
});

describe('two-factor challenge', function () {
    test('renders after the password step', function () {
        Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true]);
        $user = User::factory()->create();

        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect(route('two-factor.login'));

        $response = $this->get(route('two-factor.login'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('auth/two-factor-challenge'));

        exportPageFixture($response);
    });

    test('sends a visitor who has not passed the password step to the login page', function () {
        $this->get(route('two-factor.login'))->assertRedirect(route('login'));
    });
});
