<?php

use App\Actions\User\DeleteUserMembershipAction;
use App\Exceptions\User\LastOrganizationException;
use App\Models\Organization;
use App\Models\User;

test('it removes the user from the organization and keeps their others', function () {
    $other = Organization::factory()->create();
    $user = User::factory()->create();
    attachUserToOrg($user, $other);

    DeleteUserMembershipAction::run($user, Organization::default());

    expect($user->belongsToOrganization(Organization::default()))->toBeFalse()
        ->and($user->belongsToOrganization($other))->toBeTrue();
});

test('a user is never removed from their only organization', function () {
    $user = User::factory()->create();

    expect(fn () => DeleteUserMembershipAction::run($user, Organization::default()))
        ->toThrow(LastOrganizationException::class);

    expect($user->belongsToOrganization(Organization::default()))->toBeTrue();
});
