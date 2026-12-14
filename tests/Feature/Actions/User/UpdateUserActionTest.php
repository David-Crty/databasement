<?php

use App\Actions\Role\SyncUserAbilitiesAction;
use App\Actions\User\UpdateUserAction;
use App\Enums\Ability;
use App\Exceptions\User\LastSuperAdminException;
use App\Models\User;
use App\Services\CurrentOrganization;

test('it updates the profile, the role and the direct abilities in the organization', function () {
    $org = app(CurrentOrganization::class)->model();
    $user = User::factory()->create(['role' => 'member']);

    UpdateUserAction::run($user, $org, 'Renamed', 'renamed@example.com', 'viewer', [Ability::ManageAgents->value], null);

    $user->refresh();
    expect($user->name)->toBe('Renamed')
        ->and($user->email)->toBe('renamed@example.com')
        ->and($user->roleNameIn($org))->toBe('viewer')
        ->and($user->directAbilitiesIn($org))->toBe([Ability::ManageAgents->value]);
});

test('null keeps the email, the direct abilities and the super admin flag', function () {
    $org = app(CurrentOrganization::class)->model();
    $user = User::factory()->superAdmin()->create(['email' => 'kept@example.com']);
    User::factory()->superAdmin()->create();
    SyncUserAbilitiesAction::run($user, [Ability::UseAdminer->value], $org);

    UpdateUserAction::run($user, $org, 'Renamed', null, 'member', null, null);

    $user->refresh();
    expect($user->email)->toBe('kept@example.com')
        ->and($user->super_admin)->toBeTrue()
        ->and($user->directAbilitiesIn($org))->toBe([Ability::UseAdminer->value]);
});

test('a super admin can be demoted while another one remains', function () {
    $user = User::factory()->superAdmin()->create();
    User::factory()->superAdmin()->create();

    UpdateUserAction::run($user, app(CurrentOrganization::class)->model(), $user->name, $user->email, 'member', null, false);

    expect($user->fresh()->super_admin)->toBeFalse();
});

test('the last super admin cannot be demoted', function () {
    $user = User::factory()->superAdmin()->create(['name' => 'Root']);

    expect(fn () => UpdateUserAction::run($user, app(CurrentOrganization::class)->model(), 'Renamed', $user->email, 'member', null, false))
        ->toThrow(LastSuperAdminException::class);

    expect($user->fresh())->super_admin->toBeTrue()->name->toBe('Root');
});
