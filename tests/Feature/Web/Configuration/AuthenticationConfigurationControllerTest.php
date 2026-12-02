<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('every member sees the SSO environment variables', function () {
    config(['oauth.only_mode' => true, 'oauth.providers.github.auto_create_users' => null, 'oauth.auto_create_users' => true]);

    $response = $this->actingAs(User::factory()->withAbilities([])->create())
        ->get(route('configuration.authentication'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('configuration/authentication')
            ->where('environment.0', [
                'env' => 'OAUTH_ONLY_MODE',
                'value' => 'true',
                'description' => 'Hide the password login form and require OAuth/SSO sign-in.',
            ])
            // A provider without its own setting follows the global one.
            ->where('environment.7.env', 'OAUTH_GITHUB_AUTO_CREATE_USERS')
            ->where('environment.7.value', 'true')
            ->where('environment.10.env', 'OAUTH_DEFAULT_ORGANIZATION_ID')
            ->has('environment', 13)
        );

    exportPageFixture($response);
});
