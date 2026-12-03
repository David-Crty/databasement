<?php

use App\Actions\User\CreateUserAction;
use App\Enums\Ability;
use App\Models\Organization;
use App\Services\CurrentOrganization;

test('it invites a member of the organization with a role and direct abilities, and no password', function () {
    $org = app(CurrentOrganization::class)->model();

    $user = CreateUserAction::run($org, 'New User', 'new@example.com', 'member', [Ability::UseAdminer->value], false);

    expect($user->password)->toBeNull()
        ->and($user->invitation_token)->not->toBeNull()
        ->and($user->getInvitationUrl())->toContain('/invitation/')
        ->and($user->belongsToOrganization($org))->toBeTrue()
        ->and($user->roleNameIn($org))->toBe('member')
        ->and($user->directAbilitiesIn($org))->toBe([Ability::UseAdminer->value])
        ->and($user->super_admin)->toBeFalse();
});

test('null abilities leave the direct abilities unset, and the flag makes a super admin', function () {
    $user = CreateUserAction::run(app(CurrentOrganization::class)->model(), 'Root', 'root@example.com', 'admin', null, true);

    expect($user->isSuperAdmin())->toBeTrue()
        ->and($user->directAbilitiesIn(Organization::default()))->toBe([]);
});
