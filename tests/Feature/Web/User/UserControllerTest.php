<?php

use App\Actions\Role\AssignRoleToUserAction;
use App\Actions\Role\CreateRoleAction;
use App\Actions\Role\SyncUserAbilitiesAction;
use App\Actions\User\CreateUserAction;
use App\Actions\User\DeleteUserAction;
use App\Actions\User\UpdateUserAction;
use App\Enums\Ability;
use App\Exceptions\User\UserInOtherOrganizationsException;
use App\Models\Organization;
use App\Models\User;
use App\Services\CurrentOrganization;
use Inertia\Support\SessionKey;
use Inertia\Testing\AssertableInertia as Assert;

function userManager(): User
{
    return User::factory()->withAbilities([Ability::ManageUsers->value])->create();
}

describe('index', function () {
    test('manage-users lists the organization\'s members with what may be done to each', function () {
        $actor = User::factory()->withAbilities([Ability::ManageUsers->value])->create(['name' => 'Ann Manager']);
        User::factory()->create(['name' => 'Pending Pete', 'invitation_token' => 'token', 'invitation_accepted_at' => null]);
        User::factory()->superAdmin()->create(['name' => 'Super Sue']);
        $outside = User::factory()->create(['name' => 'Outsider']);
        $outside->organizations()->sync([Organization::factory()->create()->id]);

        $response = $this->actingAs($actor)
            ->get(route('users.index', ['sort' => 'name', 'direction' => 'asc']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('user/index')
                ->where('can.create', true)
                ->has('users.data', 3)
                ->where('users.data.1.name', 'Pending Pete')
                ->where('users.data.1.active', false)
                ->where('users.data.1.role', 'Viewer')
                ->where('users.data.1.can', ['copyInvitationLink' => true, 'update' => true, 'removeFromOrganization' => true, 'delete' => true])
                // Removing would leave Pete without an organization.
                ->where('users.data.1.removeBlockedReason', __('This user only belongs to this organization. Removing them would leave them without access.'))
                ->where('users.data.1.deleteBlockedReason', null)
                ->where('users.data.2.name', 'Super Sue')
                ->where('users.data.2.isSuperAdmin', true)
                ->where('users.data.2.can.update', false)
                ->where('users.data.0.isCurrentUser', true)
                ->where('users.data.0.can.delete', false)
                ->has('roleOptions', 4)
                ->where('statusOptions.0.value', 'active')
            );

        exportPageFixture($response);
    });

    test('without manage-users, the users list is forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
            ->get(route('users.index'))
            ->assertForbidden();
    });

    test('the search, role and status filters narrow the list', function () {
        User::factory()->create(['name' => 'John Doe', 'role' => 'member']);
        User::factory()->create(['name' => 'Jane Smith', 'role' => 'member', 'invitation_accepted_at' => null]);
        User::factory()->create(['name' => 'John Viewer']);

        $this->actingAs(User::factory()->superAdmin()->create(['name' => 'Admin', 'email' => 'admin@example.test']))
            ->get(route('users.index', ['search' => 'John', 'role' => 'member']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.values', ['search' => 'John', 'role' => 'member', 'status' => ''])
                ->has('users.data', 1)
                ->where('users.data.0.name', 'John Doe')
            );

        $this->get(route('users.index', ['status' => 'pending']))
            ->assertInertia(fn (Assert $page) => $page->has('users.data', 1)->where('users.data.0.name', 'Jane Smith'));
    });

    test('an unknown status is rejected', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->get(route('users.index', ['status' => 'banned']))
            ->assertSessionHasErrors('status');
    });
});

describe('create', function () {
    test('manage-users opens the invite form, without the super admin flag', function () {
        $response = $this->actingAs(userManager())
            ->get(route('users.create'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('user/create')
                ->where('can', ['superAdmin' => false, 'manageAbilities' => true, 'addExisting' => false])
                ->where('roles.0.value', 'admin')
                ->has('roles.0.abilities', count(Ability::cases()))
                ->has('abilityGroups', 2)
                ->where('availableUsers', [])
            );

        exportPageFixture($response);
    });

    test('with several organizations, a super admin may also add an existing user', function () {
        $other = Organization::factory()->create();
        $outsider = User::factory()->create(['name' => 'Outsider', 'email' => 'out@example.com']);
        $outsider->organizations()->sync([$other->id]);

        $response = $this->actingAs(User::factory()->superAdmin()->create())
            ->get(route('users.create'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.superAdmin', true)
                ->where('can.addExisting', true)
                ->where('availableUsers', [['value' => $outsider->id, 'label' => 'Outsider (out@example.com)']])
            );

        exportPageFixture($response, 'super-admin');
    });

    test('without manage-users, inviting a user is forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
            ->get(route('users.create'))
            ->assertForbidden();

        $this->post(route('users.store'), ['name' => 'X', 'email' => 'x@example.com', 'role' => 'member'])->assertForbidden();
    });

    test('inviting a user flashes their invitation link once', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->post(route('users.store'), ['name' => 'New User', 'email' => 'new@example.com', 'role' => 'member'])
            ->assertRedirect(route('users.index'))
            ->assertInertiaFlash('toast.type', 'success')
            ->assertInertiaFlash('invitationUrl');

        $user = User::where('email', 'new@example.com')->firstOrFail();
        expect(session(SessionKey::FLASH_DATA)['invitationUrl'])->toBe($user->getInvitationUrl());
        expect($user->roleNameIn(Organization::default()))->toBe('member')
            ->and($user->password)->toBeNull();
    });

    test('a super admin may make the user a super admin, others may not', function (bool $actorIsSuperAdmin) {
        $actor = $actorIsSuperAdmin ? User::factory()->superAdmin()->create() : userManager();
        CreateUserAction::shouldRun()->once()->withArgs(fn (Organization $organization, string $name, string $email, string $role, ?array $abilities, bool $superAdmin) => $email === 'a@example.com'
            && $role === 'admin'
            && $abilities === [Ability::UseAdminer->value]
            && $superAdmin === $actorIsSuperAdmin)
            ->andReturn(User::factory()->make());

        $this->actingAs($actor)->post(route('users.store'), [
            'name' => 'A', 'email' => 'a@example.com', 'role' => 'admin', 'abilities' => [Ability::UseAdminer->value], 'super_admin' => true,
        ]);
    })->with(['super admin' => true, 'manage-users holder' => false]);

    test('the email is unique and the role must exist', function () {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->actingAs(userManager())
            ->post(route('users.store'), ['name' => 'X', 'email' => 'taken@example.com', 'role' => 'emperor', 'abilities' => ['fly']])
            ->assertSessionHasErrors(['email', 'role', 'abilities.0']);
    });
});

describe('edit', function () {
    test('the form starts from the user\'s role and direct abilities here', function () {
        $member = User::factory()->create(['role' => 'member']);
        SyncUserAbilitiesAction::run($member, [Ability::ManageAgents->value], app(CurrentOrganization::class)->model());

        $response = $this->actingAs(userManager())
            ->get(route('users.edit', $member))
            ->assertInertia(fn (Assert $page) => $page
                ->component('user/edit')
                ->where('user.role', 'member')
                ->where('user.abilities', [Ability::ManageAgents->value])
                ->where('user.isOAuth', false)
                ->where('can', ['superAdmin' => false, 'manageAbilities' => true])
            );

        exportPageFixture($response);
    });

    test('a custom role is kept on save, not downgraded to member', function () {
        $org = app(CurrentOrganization::class)->model();
        CreateRoleAction::run('release-manager', 'Release Manager', [Ability::DownloadSnapshots->value]);
        $member = User::factory()->create();
        AssignRoleToUserAction::run($member, 'release-manager', $org);

        $this->actingAs(userManager())
            ->get(route('users.edit', $member))
            ->assertInertia(fn (Assert $page) => $page->where('user.role', 'release-manager'));

        $this->put(route('users.update', $member), ['name' => 'Renamed', 'email' => $member->email, 'role' => 'release-manager'])
            ->assertRedirect(route('users.index'));

        expect($member->fresh()->roleNameIn($org))->toBe('release-manager');
    });

    test('manage-users updates the profile, role and direct abilities, even its own', function () {
        $actor = userManager();
        $org = app(CurrentOrganization::class)->model();

        $this->actingAs($actor)
            ->put(route('users.update', $actor), [
                'name' => 'Renamed', 'email' => 'renamed@example.com', 'role' => 'member', 'abilities' => [Ability::ManageUsers->value, Ability::ManageVolumes->value],
            ])
            ->assertRedirect(route('users.index'))
            ->assertInertiaFlash('toast.type', 'success');

        expect($actor->fresh()->email)->toBe('renamed@example.com')
            ->and($actor->fresh()->roleNameIn($org))->toBe('member')
            ->and($actor->fresh()->can(Ability::ManageVolumes->value))->toBeTrue();
    });

    test('only a super admin changes the super admin flag; an SSO user keeps their email', function (bool $actorIsSuperAdmin) {
        $target = oauthUser();
        UpdateUserAction::shouldRun()->once()->withArgs(fn (User $user, Organization $organization, string $name, ?string $email, string $role, ?array $abilities, ?bool $superAdmin) => $user->is($target)
            && $email === null
            && $superAdmin === ($actorIsSuperAdmin ? true : null));

        $this->actingAs($actorIsSuperAdmin ? User::factory()->superAdmin()->create() : userManager())
            ->put(route('users.update', $target), ['name' => 'X', 'email' => 'hacked@example.com', 'role' => 'member', 'super_admin' => true]);
    })->with(['super admin' => true, 'manage-users holder' => false]);

    test('demoting the last super admin is refused with a toast', function () {
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin)
            ->from(route('users.edit', $admin))
            ->put(route('users.update', $admin), ['name' => $admin->name, 'email' => $admin->email, 'role' => 'admin', 'super_admin' => false])
            ->assertRedirect(route('users.edit', $admin))
            ->assertInertiaFlash('toast.type', 'error');

        expect($admin->fresh()->super_admin)->toBeTrue();
    });

    test('manage-users may not edit a super admin, nor a user outside the organization', function () {
        $outsider = User::factory()->create();
        $outsider->organizations()->sync([Organization::factory()->create()->id]);

        $this->actingAs(userManager())->get(route('users.edit', User::factory()->superAdmin()->create()))->assertForbidden();
        $this->get(route('users.edit', $outsider))->assertForbidden();
        $this->put(route('users.update', $outsider), ['name' => 'X', 'email' => 'x@example.com', 'role' => 'member'])->assertForbidden();
    });

    test('without manage-users, editing a user is forbidden', function () {
        $target = User::factory()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
            ->get(route('users.edit', $target))
            ->assertForbidden();
    });
});

describe('destroy', function () {
    test('who may delete whom', function (string $actorType, bool $targetSuperAdmin, int $targetOrgCount, string $expected) {
        $actor = $actorType === 'super_admin' ? User::factory()->superAdmin()->create() : userManager();
        $target = $targetSuperAdmin ? User::factory()->superAdmin()->create() : User::factory()->create();

        if ($targetOrgCount > 1) {
            attachUserToOrg($target, Organization::factory()->create(), 'member');
        }

        $response = $this->actingAs($actor)->delete(route('users.destroy', $target));

        match ($expected) {
            'allowed' => $response->assertInertiaFlash('toast.type', 'success'),
            'forbidden' => $response->assertForbidden(),
            'blocked' => $response->assertSessionHasErrors('user'),
        };

        expect(User::find($target->id) === null)->toBe($expected === 'allowed');
    })->with([
        'super admin deletes a user of several organizations' => ['super_admin', false, 2, 'allowed'],
        'super admin deletes another super admin' => ['super_admin', true, 1, 'allowed'],
        'manage-users holder deletes a user' => ['admin', false, 1, 'allowed'],
        'manage-users holder blocked from deleting a user of several organizations' => ['admin', false, 2, 'blocked'],
        'manage-users holder cannot delete a super admin' => ['admin', true, 1, 'forbidden'],
    ]);

    test('a deletion the action refuses is answered with an error toast', function () {
        $target = User::factory()->create();
        DeleteUserAction::shouldRun()->withArgs(fn (User $user, bool $acrossOrganizations) => $user->is($target) && ! $acrossOrganizations)
            ->andThrow(new UserInOtherOrganizationsException);

        $this->actingAs(userManager())
            ->delete(route('users.destroy', $target))
            ->assertInertiaFlash('toast.type', 'error');
    });

    test('nobody deletes themselves', function () {
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin)->delete(route('users.destroy', $admin))->assertForbidden();
    });

    test('without manage-users, deleting a user is forbidden', function () {
        $target = User::factory()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create())
            ->delete(route('users.destroy', $target))
            ->assertForbidden();
    });
});
