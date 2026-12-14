<?php

use App\Models\User;
use Illuminate\Support\Facades\Cookie;
use Inertia\Testing\AssertableInertia as Assert;

describe('edit', function () {
    test('lists the available languages', function () {
        $response = $this->actingAs(User::factory()->create())
            ->get(route('preferences.edit'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/preferences')
                ->where('locales.0', ['value' => 'en', 'label' => 'English'])
                ->where('locales', fn ($locales) => collect($locales)->contains('label', 'Français'))
                ->where('app.locale', 'en')
            );

        exportPageFixture($response);
    });

    test('the page is in the language of the locale cookie', function () {
        $this->actingAs(User::factory()->create())
            ->withCookie('locale', 'fr')
            ->get(route('preferences.edit'))
            ->assertInertia(fn (Assert $page) => $page->where('app.locale', 'fr'));
    });

    test('the demo user may choose their language and theme', function () {
        config(['app.demo_mode' => true]);

        $this->actingAs(User::factory()->create(['email' => User::DEMO_EMAIL]))
            ->get(route('preferences.edit'))
            ->assertOk();
    });
});

describe('update', function () {
    test('saves the language in a cookie and reloads the app in it', function () {
        $this->actingAs(User::factory()->create())
            ->put(route('preferences.update'), ['locale' => 'fr'])
            ->assertRedirect(route('preferences.edit'))
            ->assertInertiaFlash('toast.type', 'success');

        expect(Cookie::queued('locale'))->not->toBeNull()
            ->and(Cookie::queued('locale')->getValue())->toBe('fr');
    });

    test('an unknown language is rejected', function () {
        $this->actingAs(User::factory()->create())
            ->put(route('preferences.update'), ['locale' => 'xx'])
            ->assertSessionHasErrors('locale');

        expect(Cookie::queued('locale'))->toBeNull();
    });
});
