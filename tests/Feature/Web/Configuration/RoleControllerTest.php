<?php

use App\Actions\Role\AssignRoleToUserAction;
use App\Actions\Role\CreateRoleAction;
use App\Actions\Role\UpdateRoleAction;
use App\Enums\Ability;
use App\Models\User;
use App\Services\CurrentOrganization;
use Inertia\Testing\AssertableInertia as Assert;
use Silber\Bouncer\Database\Role;

function roleNamed(string $name): Role
{
    return Role::query()->where('name', $name)->firstOrFail();
}

describe('index', function () {
    test('a super admin sees every role, its abilities and members, and may change them', function () {
        $custom = CreateRoleAction::run('temp-role', 'Temporary', [Ability::RunBackups->value]);
        AssignRoleToUserAction::run(User::factory()->create(), 'temp-role', app(CurrentOrganization::class)->model());

        $response = $this->actingAs(User::factory()->superAdmin()->create())
            ->get(route('configuration.roles'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('configuration/roles')
                ->where('can.create', true)
                ->where('roles.0.name', 'admin')
                ->where('roles.0.builtIn', true)
                ->where('roles.0.can', ['update' => true, 'delete' => false])
                ->where('roles.4', [
                    'id' => $custom->getKey(),
                    'name' => 'temp-role',
                    'title' => 'Temporary',
                    'builtIn' => false,
                    'abilities' => [['value' => 'run-backups', 'label' => Ability::RunBackups->label()]],
                    'abilityValues' => ['run-backups'],
                    'members' => 1,
                    'can' => ['update' => true, 'delete' => true],
                ])
                ->has('abilityGroups', 2)
            );

        exportPageFixture($response);
    });

    test('every member may view the roles, read-only', function () {
        $response = $this->actingAs(User::factory()->withAbilities(array_map(fn (Ability $ability) => $ability->value, Ability::cases()))->create())
            ->get(route('configuration.roles'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.create', false)
                ->where('roles.1.name', 'member')
                ->where('roles.1.can', ['update' => false, 'delete' => false])
            );

        exportPageFixture($response, 'read-only');
    });
});

describe('store', function () {
    test('a super admin creates a role, named after its title', function () {
        CreateRoleAction::run('backup-operator', 'Taken', []);

        $this->actingAs(User::factory()->superAdmin()->create())
            ->post(route('roles.store'), ['title' => 'Backup Operator', 'abilities' => [Ability::RunBackups->value, Ability::ManageVolumes->value]])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Role created.');

        $role = roleNamed('backup-operator-2');
        expect($role->title)->toBe('Backup Operator')
            ->and($role->abilities->pluck('name')->sort()->values()->all())->toBe(['manage-volumes', 'run-backups']);
    });

    test('an unknown ability is rejected', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->post(route('roles.store'), ['title' => 'Root', 'abilities' => ['everything']])
            ->assertSessionHasErrors('abilities.0');
    });

    test('a non-super-admin cannot create a role, whatever their abilities', function () {
        $this->actingAs(User::factory()->withAbilities(array_map(fn (Ability $ability) => $ability->value, Ability::cases()))->create())
            ->post(route('roles.store'), ['title' => 'Root', 'abilities' => []])
            ->assertForbidden();
    });
});

describe('update', function () {
    test('a super admin changes a role\'s abilities', function () {
        $member = roleNamed('member');
        UpdateRoleAction::shouldRun()->once()->withArgs(fn (Role $role, string $title, array $abilities) => $role->is($member)
            && $title === 'Member'
            && $abilities === ['run-backups']);

        $this->actingAs(User::factory()->superAdmin()->create())
            ->put(route('roles.update', $member), ['title' => 'Member', 'abilities' => [Ability::RunBackups->value]])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Role updated.');
    });

    test('a non-super-admin cannot change a role', function () {
        $this->actingAs(User::factory()->create())
            ->put(route('roles.update', roleNamed('member')), ['title' => 'Member', 'abilities' => []])
            ->assertForbidden();
    });
});

describe('destroy', function () {
    test('a super admin deletes a custom role', function () {
        $custom = CreateRoleAction::run('temp-role', 'Temporary', []);

        $this->actingAs(User::factory()->superAdmin()->create())
            ->delete(route('roles.destroy', $custom))
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Role deleted.');

        expect(Role::query()->whereKey($custom->getKey())->exists())->toBeFalse();
    });

    test('built-in roles cannot be deleted, nor any role by a non-super-admin', function () {
        $this->actingAs(User::factory()->superAdmin()->create())
            ->delete(route('roles.destroy', roleNamed('member')))
            ->assertForbidden();

        $custom = CreateRoleAction::run('temp-role', 'Temporary', []);
        $this->actingAs(User::factory()->create())
            ->delete(route('roles.destroy', $custom))
            ->assertForbidden();

        expect(Role::query()->whereKey($custom->getKey())->exists())->toBeTrue();
    });

    test('a role still assigned to users is kept, with the reason', function () {
        $custom = CreateRoleAction::run('temp-role', 'Temporary', []);
        AssignRoleToUserAction::run(User::factory()->create(), 'temp-role', app(CurrentOrganization::class)->model());

        $this->actingAs(User::factory()->superAdmin()->create())
            ->delete(route('roles.destroy', $custom))
            ->assertInertiaFlash('toast.type', 'error');

        expect(Role::query()->whereKey($custom->getKey())->exists())->toBeTrue();
    });
});
