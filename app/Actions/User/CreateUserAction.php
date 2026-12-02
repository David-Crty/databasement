<?php

namespace App\Actions\User;

use App\Actions\Role\AssignRoleToUserAction;
use App\Actions\Role\SyncUserAbilitiesAction;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

/**
 * Invites a user into an organization: an account without a password, its
 * role and direct abilities there, and an invitation token to set one.
 */
class CreateUserAction
{
    use AsFake, AsObject;

    /**
     * @param  list<string>|null  $abilities  direct abilities, or null to leave them unset
     */
    public function handle(Organization $organization, string $name, string $email, string $role, ?array $abilities, bool $superAdmin): User
    {
        return DB::transaction(function () use ($organization, $name, $email, $role, $abilities, $superAdmin): User {
            $user = User::create([
                'name' => $name,
                'email' => $email,
                'password' => null,
                'super_admin' => $superAdmin,
            ]);

            $user->organizations()->attach($organization->id);
            AssignRoleToUserAction::run($user, $role, $organization);

            if ($abilities !== null) {
                SyncUserAbilitiesAction::run($user, $abilities, $organization);
            }

            $user->generateInvitationToken();

            return $user;
        });
    }
}
