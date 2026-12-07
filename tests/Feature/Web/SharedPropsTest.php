<?php

use App\Models\Organization;
use App\Models\User;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

test('guests get the app settings and no signed-in data', function () {
    $this->get(route('changelog').'/missing')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page
            ->component('error')
            ->where('status', 404)
            ->where('auth.user', null)
            ->has('app.locale')
            ->missing('nav')
        );
});

test('a server error page renders without the organization data that may have failed', function () {
    config(['app.debug' => false]);
    Route::middleware('web')->get('/_broken', fn () => throw new RuntimeException('database gone'));
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get('/_broken')
        ->assertInternalServerError()
        ->assertInertia(fn (Assert $page) => $page
            ->component('error')
            ->where('auth.user.email', $user->email)
            ->missing('nav')
            ->missing('organization')
        );
});

test('a member gets their identity, the organization and the sidebar counters', function () {
    $user = User::factory()->withAbilities([])->create();
    \App\Models\Snapshot::factory()->create()->job->update(['status' => 'running']);

    $this->actingAs($user)
        ->get(route('changelog'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.email', $user->email)
            ->where('auth.user.isSuperAdmin', false)
            ->where('organization.current.name', 'Default')
            ->where('organization.switchable', [])
            ->where('nav.runningSnapshots', 1)
            ->where('nav.runningRestores', 0)
            ->where('auth.can.viewUsers', false)
        );
});

test('a member of several organizations can switch between them', function () {
    $user = User::factory()->create();
    attachUserToOrg($user, Organization::factory()->create(['name' => 'Acme']));

    $this->actingAs($user)
        ->get(route('changelog'))
        ->assertInertia(fn (Assert $page) => $page->has('organization.switchable', 2));
});

test('the sidebar poll recomputes only the counters', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('changelog'))
        ->assertInertia(fn (Assert $page) => $page
            ->reloadOnly('nav', fn (Assert $reload) => $reload
                ->has('nav')
                ->missing('organization')
                ->missing('html')
            )
        );
});

test('the release check is deferred and loaded once', function () {
    Cache::forget('github_latest_release');
    Http::fake(['api.github.com/*' => Http::response(['tag_name' => 'v1.2.0'])]);
    config(['app.version' => '1.0.0']);

    $this->actingAs(User::factory()->create())
        ->get(route('changelog'))
        ->assertInertia(fn (Assert $page) => $page
            ->missing('version')
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->where('version.current', 'v1.0.0')
                ->where('version.latest', 'v1.2.0')
                ->where('version.upToDate', false)
            )
        );
});

test('history state is encrypted only over HTTPS', function (string $scheme, bool $encrypted) {
    $this->actingAs(User::factory()->create())
        ->get(preg_replace('#^https?://#', "{$scheme}://", route('changelog')))
        ->assertInertia(fn (Assert $page) => expect(isset($page->toArray()['encryptHistory']))->toBe($encrypted));
})->with([
    'https' => ['https', true],
    'http' => ['http', false],
]);

test('an expired page sends an Inertia visit back with a GET', function () {
    Route::middleware('web')->put('/_expired', fn () => throw new TokenMismatchException);

    $this->actingAs(User::factory()->create())
        ->from(route('volumes.index'))
        ->put('/_expired', [], ['X-Inertia' => 'true'])
        ->assertStatus(303)
        ->assertRedirect(route('volumes.index'))
        ->assertInertiaFlash('toast.type', 'warning');
});
