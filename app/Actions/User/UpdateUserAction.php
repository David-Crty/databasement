<?php

namespace App\Actions\User;

use App\Actions\Role\AssignRoleToUserAction;
use App\Actions\Role\SyncUserAbilitiesAction;
use App\Exceptions\User\LastSuperAdminException;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

/**
 * Updates a user's profile, and their role and direct abilities in an
 * organization.
 */
class UpdateUserAction
{
    use AsFake, AsObject;

    /**
     * @param  string|null  $email  null keeps the email (an SSO user's is managed by the provider)
     * @param  list<string>|null  $abilities  direct abilities, or null to leave them as they are
     * @param  bool|null  $superAdmin  null leaves the flag as it is
     *
     * @throws LastSuperAdminException when the only super admin would lose the flag
     */
    public function handle(User $user, Organization $organization, string $name, ?string $email, string $role, ?array $abilities, ?bool $superAdmin): void
    {
        DB::transaction(function () use ($user, $organization, $name, $email, $role, $abilities, $superAdmin): void {
            if ($superAdmin === false && $user->isSuperAdmin() && User::lockSuperAdmins()->diff([$user->id])->isEmpty()) {
                throw new LastSuperAdminException;
            }

            $user->update(array_filter([
                'name' => $name,
                'email' => $email,
                'super_admin' => $superAdmin,
            ], fn ($value) => $value !== null));

            AssignRoleToUserAction::run($user, $role, $organization);

            if ($abilities !== null) {
                SyncUserAbilitiesAction::run($user, $abilities, $organization);
            }
        });
    }
}
