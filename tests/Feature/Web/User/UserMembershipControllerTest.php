<?php

use App\Actions\User\AssignUserToOrganizationAction;
use App\Actions\User\DeleteUserMembershipAction;
use App\Enums\Ability;
use App\Exceptions\User\LastOrganizationException;
use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;

/**
 * A user who belongs to another organization only.
 */
function outsider(): User
{
    $user = User::factory()->create();
    $user->organizations()->sync([Organization::factory()->create()->id]);

    return $user;
}

describe('store', function () {
    test('manage-users adds an existing user with a role', function () {
        $user = outsider();

        $this->actingAs(User::factory()->withAbilities([Ability::ManageUsers->value])->create())
            ->post(route('user-memberships.store'), ['user_id' => $user->id, 'role' => 'viewer'])
            ->assertRedirect(route('users.index'))
            ->assertInertiaFlash('toast.type', 'success');

        expect($user->roleNameIn(Organization::default()))->toBe('viewer');
    });

    test('the user and role reach the action', function () {
        $user = outsider();
        AssignUserToOrganizationAction::shouldRun()->once()->withArgs(fn (User $member, Organization $organization, string $role) => $member->is($user)
            && $organization->is(app(CurrentOrganization::class)->model())
            && $role === 'member');

        $this->actingAs(User::factory()->superAdmin()->create())
            ->post(route('user-memberships.store'), ['user_id' => $user->id, 'role' => 'member']);
    });

    test('a member already in the organization, or an unknown role, is rejected', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->post(route('user-memberships.store'), ['user_id' => User::factory()->create()->id, 'role' => 'member'])
            ->assertSessionHasErrors('user_id');

        $this->post(route('user-memberships.store'), ['user_id' => outsider()->id, 'role' => 'emperor'])
            ->assertSessionHasErrors('role');
    });

    test('without manage-users, adding a member is forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
            ->post(route('user-memberships.store'), ['user_id' => outsider()->id, 'role' => 'member'])
            ->assertForbidden();
    });
});

describe('destroy', function () {
    test('who may remove whom', function (string $actorType, bool $targetSuperAdmin, int $targetOrgCount, string $expected) {
        $actor = $actorType === 'super_admin'
            ? User::factory()->superAdmin()->create()
            : User::factory()->withAbilities([Ability::ManageUsers->value])->create();
        $target = $targetSuperAdmin ? User::factory()->superAdmin()->create() : User::factory()->create();

        if ($targetOrgCount > 1) {
            attachUserToOrg($target, Organization::factory()->create(), 'member');
        }

        $response = $this->actingAs($actor)->delete(route('user-memberships.destroy', $target));

        match ($expected) {
            'allowed' => $response->assertInertiaFlash('toast.type', 'success'),
            'forbidden' => $response->assertForbidden(),
            'blocked' => $response->assertSessionHasErrors('user'),
        };

        expect($target->belongsToOrganization(Organization::default()))->toBe($expected !== 'allowed');
    })->with([
        'super admin removes a user of several organizations' => ['super_admin', false, 2, 'allowed'],
        'manage-users holder removes a user of several organizations' => ['admin', false, 2, 'allowed'],
        'blocked when it is the user\'s only organization' => ['admin', false, 1, 'blocked'],
        'manage-users holder cannot remove a super admin' => ['admin', true, 2, 'forbidden'],
    ]);

    test('a removal the action refuses is answered with an error toast', function () {
        $target = User::factory()->create();
        attachUserToOrg($target, Organization::factory()->create());
        DeleteUserMembershipAction::shouldRun()->andThrow(new LastOrganizationException);

        $this->actingAs(User::factory()->withAbilities([Ability::ManageUsers->value])->create())
            ->delete(route('user-memberships.destroy', $target))
            ->assertInertiaFlash('toast.type', 'error');
    });

    test('nobody removes themselves, nor a user outside the organization', function () {
        $actor = User::factory()->withAbilities([Ability::ManageUsers->value])->create();

        $this->actingAs($actor)->delete(route('user-memberships.destroy', $actor))->assertForbidden();
        $this->delete(route('user-memberships.destroy', outsider()))->assertForbidden();
    });

    test('without manage-users, removing a member is forbidden', function () {
        $target = User::factory()->create();
        attachUserToOrg($target, Organization::factory()->create(), 'member');

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
            ->delete(route('user-memberships.destroy', $target))
            ->assertForbidden();
    });
});
