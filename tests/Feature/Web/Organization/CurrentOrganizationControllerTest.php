<?php

use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;

test('a member can switch to an organization they belong to', function () {
    $user = User::factory()->create();
    $otherOrg = Organization::factory()->create();
    attachUserToOrg($user, $otherOrg, 'member');

    $this->actingAs($user)
        ->put(route('current-organization.update'), ['organization_id' => $otherOrg->id])
        ->assertRedirect(route('dashboard'))
        ->assertCookie(CurrentOrganization::COOKIE_NAME, $otherOrg->id);
});

test('a member cannot switch to an organization they do not belong to', function () {
    $user = User::factory()->create();
    $foreignOrg = Organization::factory()->create();

    $this->actingAs($user)
        ->put(route('current-organization.update'), ['organization_id' => $foreignOrg->id])
        ->assertForbidden();
});

test('an organization id that is not a string is refused', function () {
    $this->actingAs(User::factory()->superAdmin()->create())
        ->put(route('current-organization.update'), ['organization_id' => ['not', 'a', 'string']])
        ->assertForbidden();
});

test('a super admin can switch to any organization', function () {
    $admin = User::factory()->superAdmin()->create();
    $otherOrg = Organization::factory()->create();

    $this->actingAs($admin)
        ->put(route('current-organization.update'), ['organization_id' => $otherOrg->id])
        ->assertRedirect(route('dashboard'))
        ->assertCookie(CurrentOrganization::COOKIE_NAME, $otherOrg->id);
});

test('an Inertia visit switching organization reloads the whole app', function () {
    $user = User::factory()->superAdmin()->create();
    $otherOrg = Organization::factory()->create();

    $this->actingAs($user)
        ->put(route('current-organization.update'), ['organization_id' => $otherOrg->id], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('dashboard'));
});
