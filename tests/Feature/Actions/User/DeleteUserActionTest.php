<?php

use App\Actions\User\DeleteUserAction;
use App\Exceptions\User\LastSuperAdminException;
use App\Exceptions\User\UserInOtherOrganizationsException;
use App\Models\Organization;
use App\Models\User;

test('a user of several organizations is deleted only across organizations', function () {
    $user = User::factory()->create();
    attachUserToOrg($user, Organization::factory()->create());

    expect(fn () => DeleteUserAction::run($user, false))->toThrow(UserInOtherOrganizationsException::class);
    expect(User::find($user->id))->not->toBeNull();

    DeleteUserAction::run($user, true);

    expect(User::find($user->id))->toBeNull();
});

test('the last super admin is never deleted', function () {
    $user = User::factory()->superAdmin()->create();

    expect(fn () => DeleteUserAction::run($user, true))->toThrow(LastSuperAdminException::class);

    expect(User::find($user->id))->not->toBeNull();
});
