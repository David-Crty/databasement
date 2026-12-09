<?php

use App\Enums\Ability;
use App\Http\Middleware\DemoModeMiddleware;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Models\User;
use Illuminate\Session\Middleware\StartSession;
use Silber\Bouncer\Database\Role;

beforeEach(function () {
    $this->demoUser = User::factory()->withAbilities([
        Ability::OperateRestores->value,
        Ability::DeleteSnapshots->value,
        Ability::DownloadSnapshots->value,
    ])->create(['email' => User::DEMO_EMAIL]);
    config(['app.demo_mode' => true]);
});

// DatabaseServer restrictions
test('without manage-database-servers, the demo user cannot delete a database server', function () {
    $server = DatabaseServer::factory()->create();

    $this->actingAs($this->demoUser)
        ->delete(route('database-servers.destroy', $server))
        ->assertForbidden();

    expect($server->fresh())->not->toBeNull();
});

// Snapshot deletion is a no-op for the demo user, whatever its role grants
test('demo user deleting snapshots from the ui leaves them in place', function () {
    $snapshot = Snapshot::factory()->withFile()->create();
    $other = Snapshot::factory()->withFile()->create();

    $this->actingAs($this->demoUser)
        ->delete(route('snapshots.destroy', $snapshot))
        ->assertInertiaFlash('toast.type', 'warning');
    $this->post(route('snapshot-deletions.store'), ['ids' => [$other->id]])
        ->assertInertiaFlash('toast.type', 'warning');

    expect($snapshot->fresh())->not->toBeNull()->deleting->toBeFalse()
        ->and($other->fresh())->not->toBeNull()->deleting->toBeFalse();
});

test('demo user deleting snapshots via api leaves them in place', function () {
    $snapshot = Snapshot::factory()->withFile()->create();

    $this->actingAs($this->demoUser, 'sanctum')
        ->deleteJson("/api/v1/snapshots/{$snapshot->id}")
        ->assertStatus(202);
    $this->actingAs($this->demoUser, 'sanctum')
        ->postJson('/api/v1/snapshots/bulk-delete', ['ids' => [$snapshot->id]])
        ->assertJsonPath('queued', 1);

    expect($snapshot->fresh())->not->toBeNull()->deleting->toBeFalse();
});

// Demo user CAN do these things
test('demo user can view database servers', function () {
    DatabaseServer::factory()->create(['name' => 'Test Server']);

    $this->actingAs($this->demoUser)
        ->get(route('database-servers.index'))
        ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page->where('servers.data.0.name', 'Test Server'));
});

test('demo user can trigger backup', function () {
    $server = DatabaseServer::factory()->create(['database_names' => ['testdb']]);

    // Just verify the authorization passes (not the actual backup execution)
    expect($this->demoUser->can('backup', $server))->toBeTrue();
});

test('demo user can trigger restore', function () {
    $server = DatabaseServer::factory()->create(['database_names' => ['testdb']]);

    expect($this->demoUser->can('restore', $server))->toBeTrue();
});

test('demo user gets adminer via the isDemo bypass, not a role ability', function () {
    // The demo user is a plain viewer that lacks the use-adminer ability...
    expect($this->demoUser->can(Ability::UseAdminer->value))->toBeFalse()
        // ...yet DatabaseServerPolicy@adminer grants access through the isDemo() bypass.
        ->and($this->demoUser->can('adminer', DatabaseServer::class))->toBeTrue();

    // Proof the grant is demo-specific: an equally ability-less non-demo viewer is denied.
    $viewer = User::factory()->create();
    expect($viewer->isDemo())->toBeFalse()
        ->and($viewer->can('adminer', DatabaseServer::class))->toBeFalse();
});

test('demo user can manage scheduled restores', function () {
    [$source, $target] = createRestoreServerPair('mysql');
    $scheduledRestore = createScheduledRestore(['source' => $source, 'target' => $target]);

    expect($this->demoUser->can('create', \App\Models\ScheduledRestore::class))->toBeTrue()
        ->and($this->demoUser->can('update', $scheduledRestore))->toBeTrue()
        ->and($this->demoUser->can('delete', $scheduledRestore))->toBeTrue()
        ->and($this->demoUser->can('run', $scheduledRestore))->toBeTrue();
});

// Settings restrictions for demo users
test('demo restrictions run once the session has started, where the signed-in user is known', function () {
    $router = app('router');
    $middleware = $router->gatherRouteMiddleware($router->getRoutes()->getByName('user-password.update'));

    expect(array_search(DemoModeMiddleware::class, $middleware, true))
        ->toBeGreaterThan(array_search(StartSession::class, $middleware, true));
});

test('demo user is forbidden from the account settings route :dataset', function (string $method, string $routeName) {
    $this->actingAs($this->demoUser)
        ->call($method, route($routeName))
        ->assertForbidden();
})->with([
    ['GET', 'profile.edit'],
    ['DELETE', 'profile.destroy'],
    ['PUT', 'user-profile-information.update'],
    ['GET', 'user-password.edit'],
    ['PUT', 'user-password.update'],
    ['GET', 'two-factor.show'],
    ['POST', 'two-factor.enable'],
    ['POST', 'two-factor.confirm'],
    ['DELETE', 'two-factor.disable'],
    ['POST', 'two-factor.regenerate-recovery-codes'],
]);

test('demo user can access api tokens settings', function () {
    $this->actingAs($this->demoUser)
        ->get(route('api-tokens.index'))
        ->assertOk();
});

// First admin registration in demo mode
test('first admin can register even when demo mode is enabled', function () {
    // Delete all users to simulate fresh install
    User::query()->delete();

    // Access home page with no users - should redirect to register
    $response = $this->get(route('home'));
    $response->assertRedirect(route('register'));

    // Should still be a guest
    $this->assertGuest();

    // Register page should be accessible
    $this->get(route('register'))->assertOk();

    // Complete registration as first admin
    $response = $this->post(route('register.store'), [
        'name' => 'First Admin',
        'email' => 'admin@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ]);

    // Should redirect to dashboard after successful registration
    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('dashboard'));

    // User should be authenticated as the new admin (not demo user)
    $this->assertAuthenticated();
    expect(auth()->user()->email)->toBe('admin@example.com')
        ->and(auth()->user()->roleNameIn(\App\Models\Organization::default()))->toBe('admin')
        ->and(auth()->user()->isDemo())->toBeFalse();

    // Should be able to access dashboard
    $this->get(route('dashboard'))->assertOk();
});
// Demo user creation
test('demo user is created when visiting login page in demo mode', function () {
    // Delete all users
    User::query()->delete();

    // Create an admin so registration is closed
    User::factory()->create(['role' => 'admin']);

    config(['app.demo_mode' => true]);

    // Demo user should not exist yet
    $this->assertDatabaseMissing('users', ['email' => User::DEMO_EMAIL]);

    // Visit login page
    $this->get(route('login'))->assertOk();

    // Demo user should now exist with the demo role and be recognized as demo
    $this->assertDatabaseHas('users', ['email' => User::DEMO_EMAIL]);
    $demoUser = User::where('email', User::DEMO_EMAIL)->first();
    expect($demoUser->roleNameIn(\App\Models\Organization::default()))->toBe(DemoModeMiddleware::DEMO_ROLE)
        ->and($demoUser->isDemo())->toBeTrue()
        ->and(Role::where('name', DemoModeMiddleware::DEMO_ROLE)->sole()->getAbilities()->pluck('name')->sort()->values()->all())
        ->toBe([
            Ability::DeleteSnapshots->value,
            Ability::DownloadSnapshots->value,
            Ability::OperateRestores->value,
        ]);
});
