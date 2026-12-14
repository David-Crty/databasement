<?php

use App\Actions\User\AssignUserToOrganizationAction;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;

test('it adds the user to the organization with the role there', function () {
    $other = Organization::factory()->create();
    $user = User::factory()->create();
    $user->organizations()->sync([]);
    DB::table('assigned_roles')->where('entity_id', $user->getKey())->delete();

    AssignUserToOrganizationAction::run($user, $other, 'operator');

    expect($user->belongsToOrganization($other))->toBeTrue()
        ->and($user->roleNameIn($other))->toBe('operator')
        ->and($user->roleNameIn(Organization::default()))->toBeNull();
});
