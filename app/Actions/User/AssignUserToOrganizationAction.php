<?php

namespace App\Actions\User;

use App\Actions\Role\AssignRoleToUserAction;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

/**
 * Adds an existing user to an organization with a role there. Membership and
 * role assignment both succeed, or neither.
 */
class AssignUserToOrganizationAction
{
    use AsFake, AsObject;

    public function handle(User $user, Organization $organization, string $role): void
    {
        DB::transaction(function () use ($user, $organization, $role): void {
            User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();

            $user->organizations()->attach($organization->id);
            AssignRoleToUserAction::run($user, $role, $organization);
        });
    }
}
