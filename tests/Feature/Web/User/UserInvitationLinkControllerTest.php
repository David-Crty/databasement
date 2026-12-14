<?php

use App\Enums\Ability;
use App\Models\Organization;
use App\Models\User;

test('manage-users gets a pending user\'s invitation link', function () {
    $pending = User::factory()->create(['invitation_token' => 'test-token-456', 'invitation_accepted_at' => null]);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageUsers->value])->create())
        ->getJson(route('user-invitation-links.show', $pending))
        ->assertOk()
        ->assertExactJson(['url' => route('invitation.accept', 'test-token-456')]);
});

test('without manage-users, the invitation link is forbidden', function () {
    $pending = User::factory()->create(['invitation_token' => 'test-token', 'invitation_accepted_at' => null]);

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
        ->getJson(route('user-invitation-links.show', $pending))
        ->assertForbidden();
});

test('a user who accepted their invitation has no link', function () {
    $active = User::factory()->create(['invitation_token' => null]);

    $this->actingAs(User::factory()->superAdmin()->create())
        ->getJson(route('user-invitation-links.show', $active))
        ->assertForbidden();
});

test('a pending super admin\'s invitation link is forbidden to manage-users', function () {
    $pending = User::factory()->superAdmin()->create(['invitation_token' => 'test-token', 'invitation_accepted_at' => null]);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageUsers->value])->create())
        ->getJson(route('user-invitation-links.show', $pending))
        ->assertForbidden();
});

test('the invitation link of a user outside the current organization is forbidden to manage-users', function () {
    $outsider = User::factory()->create(['invitation_token' => 'test-token', 'invitation_accepted_at' => null]);
    $outsider->organizations()->sync([Organization::factory()->create()->id]);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageUsers->value])->create())
        ->getJson(route('user-invitation-links.show', $outsider))
        ->assertForbidden();
});
