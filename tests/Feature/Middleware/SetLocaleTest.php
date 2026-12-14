<?php

use App\Models\User;

test('applies the locale from the cookie', function () {
    $this->actingAs(User::factory()->create())
        ->withCookie('locale', 'fr')
        ->get(route('preferences.edit'))
        ->assertOk();

    expect(app()->getLocale())->toBe('fr');
});

test('detects the locale from the Accept-Language header', function () {
    $this->actingAs(User::factory()->create())
        ->withHeader('Accept-Language', 'fr-FR,fr;q=0.9,en;q=0.8')
        ->get(route('preferences.edit'))
        ->assertOk();

    expect(app()->getLocale())->toBe('fr');
});

test('the cookie takes priority over the Accept-Language header', function () {
    $this->actingAs(User::factory()->create())
        ->withCookie('locale', 'en')
        ->withHeader('Accept-Language', 'fr-FR,fr;q=0.9')
        ->get(route('preferences.edit'))
        ->assertOk();

    expect(app()->getLocale())->toBe('en');
});

test('an unknown locale falls back to the default', function () {
    $this->actingAs(User::factory()->create())
        ->withCookie('locale', 'xx')
        ->get(route('preferences.edit'))
        ->assertOk();

    expect(app()->getLocale())->toBe('en');
});
