<?php

use App\Models\OAuthIdentity;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;
use PragmaRX\Google2FA\Google2FA;

beforeEach(function () {
    Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true]);
});

/**
 * Signed in, with the password confirmed as the page and Fortify's endpoints require.
 */
function twoFactorSession(User $user): \Tests\TestCase
{
    return test()->actingAs($user)->withSession(['auth.password_confirmed_at' => time()]);
}

describe('show', function () {
    test('shows two-factor as disabled', function () {
        $response = twoFactorSession(User::factory()->withoutTwoFactor()->create())
            ->get(route('two-factor.show'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/two-factor')
                ->where('twoFactorEnabled', false)
                ->where('requiresConfirmation', true)
            );

        exportPageFixture($response);
    });

    test('shows two-factor as enabled, without the secret or the recovery codes', function () {
        $user = User::factory()->create([
            'two_factor_secret' => encrypt('test-secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['code1'])),
            'two_factor_confirmed_at' => now(),
        ]);

        $response = twoFactorSession($user)
            ->get(route('two-factor.show'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('twoFactorEnabled', true)
                ->missing('recoveryCodes')
                ->missing('secretKey')
            );

        exportPageFixture($response, 'enabled');
    });

    test('asks for the password first', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('two-factor.show'))
            ->assertRedirect(route('password.confirm'));
    });

    test('an OAuth user is turned away, having no password to confirm', function () {
        $user = User::factory()->create(['password' => null]);
        OAuthIdentity::create(['user_id' => $user->id, 'provider' => 'github', 'provider_user_id' => 'gh-123', 'email' => $user->email]);

        $this->actingAs($user)
            ->get(route('two-factor.show'))
            ->assertRedirect(route('password.confirm'));

        $this->get(route('password.confirm'))->assertForbidden();

        twoFactorSession($user)->get(route('two-factor.show'))->assertForbidden();
    });

    test('is forbidden when two-factor authentication is turned off', function () {
        config(['fortify.features' => []]);

        twoFactorSession(User::factory()->create())
            ->get(route('two-factor.show'))
            ->assertForbidden();
    });

    test('drops a setup left unconfirmed', function () {
        $user = User::factory()->create([
            'two_factor_secret' => encrypt('test-secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['code1', 'code2'])),
            'two_factor_confirmed_at' => null,
        ]);

        twoFactorSession($user)
            ->get(route('two-factor.show'))
            ->assertInertia(fn (Assert $page) => $page->where('twoFactorEnabled', false));

        expect($user->fresh())
            ->two_factor_secret->toBeNull()
            ->two_factor_recovery_codes->toBeNull();
    });

    test('a partial reload, like the sidebar poll, keeps a setup in progress', function () {
        $user = User::factory()->withoutTwoFactor()->create();

        twoFactorSession($user)
            ->get(route('two-factor.show'))
            ->assertInertia(function (Assert $page) {
                $this->postJson(route('two-factor.enable'))->assertOk();
                $page->reloadOnly('nav');
            });

        expect($user->fresh()->two_factor_secret)->not->toBeNull();
    });
});

describe('Fortify endpoints behind the page', function () {
    test('enabling hands out the setup key, and a code from the app confirms it', function () {
        $user = User::factory()->withoutTwoFactor()->create();

        twoFactorSession($user)->postJson(route('two-factor.enable'))->assertOk();

        $secret = decrypt($user->fresh()->two_factor_secret);
        $this->getJson(route('two-factor.secret-key'))->assertJsonPath('secretKey', $secret);
        $this->getJson(route('two-factor.qr-code'))->assertJsonStructure(['svg', 'url']);
        expect($user->fresh()->hasEnabledTwoFactorAuthentication())->toBeFalse();

        $this->postJson(route('two-factor.confirm'), ['code' => app(Google2FA::class)->getCurrentOtp($secret)])
            ->assertOk();

        expect($user->fresh()->two_factor_confirmed_at)->not->toBeNull();
        $this->get(route('two-factor.show'))->assertInertia(fn (Assert $page) => $page->where('twoFactorEnabled', true));
    });

    test('a wrong code does not confirm the setup', function () {
        $user = User::factory()->withoutTwoFactor()->create();

        twoFactorSession($user)->postJson(route('two-factor.enable'))->assertOk();

        $this->postJson(route('two-factor.confirm'), ['code' => '000000'])
            ->assertJsonValidationErrors('code');

        expect($user->fresh()->two_factor_confirmed_at)->toBeNull();
    });

    test('without the confirm option, enabling protects the account at once', function () {
        Features::twoFactorAuthentication(['confirm' => false, 'confirmPassword' => true]);
        $user = User::factory()->withoutTwoFactor()->create();

        twoFactorSession($user)->postJson(route('two-factor.enable'))->assertOk();

        $this->get(route('two-factor.show'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('twoFactorEnabled', true)
                ->where('requiresConfirmation', false)
            );
    });

    test('disabling removes the secret and returns to the page', function () {
        $user = User::factory()->create([
            'two_factor_secret' => encrypt('test-secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['code1'])),
            'two_factor_confirmed_at' => now(),
        ]);

        twoFactorSession($user)
            ->from(route('two-factor.show'))
            ->delete(route('two-factor.disable'))
            ->assertRedirect(route('two-factor.show'));

        expect($user->fresh()->two_factor_secret)->toBeNull();
    });
});

describe('demo mode', function () {
    test('the demo user can neither open the page nor turn two-factor on for the shared account', function () {
        config(['app.demo_mode' => true]);
        $demoUser = User::factory()->withoutTwoFactor()->create(['email' => User::DEMO_EMAIL]);

        twoFactorSession($demoUser)->get(route('two-factor.show'))->assertForbidden();
        $this->postJson(route('two-factor.enable'))->assertForbidden();

        expect($demoUser->fresh()->two_factor_secret)->toBeNull();
    });
});
