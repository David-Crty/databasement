<?php

use App\Enums\Ability;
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
