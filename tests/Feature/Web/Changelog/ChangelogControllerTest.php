<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $this->get(route('changelog'))->assertRedirect(route('login'));
});

test('any member can read the changelog, rendered from markdown', function () {
    config(['app.version' => '1.2.3']);

    $response = $this->actingAs(User::factory()->withAbilities([])->create())
        ->get(route('changelog'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('changelog/index')
            ->where('currentVersion', 'v1.2.3')
            ->where('html', fn (string $html) => str_contains($html, '1.0.0')
                && str_contains($html, '<h2>')
                && str_contains($html, '<li>')
                && ! str_contains($html, '## ['))
        );

    exportPageFixture($response);
});
