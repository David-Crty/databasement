<?php

namespace App\Actions\User;

use App\Exceptions\User\LastSuperAdminException;
use App\Exceptions\User\UserInOtherOrganizationsException;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

/**
 * Deletes a user account, from every organization it belongs to.
 */
class DeleteUserAction
{
    use AsFake, AsObject;

    /**
     * @param  bool  $acrossOrganizations  whether the account may be deleted while it belongs to more than one organization
     *
     * @throws LastSuperAdminException when the user is the only super admin
     * @throws UserInOtherOrganizationsException when the user belongs to several organizations and that is not allowed
     */
    public function handle(User $user, bool $acrossOrganizations): void
    {
        DB::transaction(function () use ($user, $acrossOrganizations): void {
            if ($user->isSuperAdmin() && User::lockSuperAdmins()->diff([$user->id])->isEmpty()) {
                throw new LastSuperAdminException;
            }

            User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();

            if (! $acrossOrganizations && $user->organizations()->count() > 1) {
                throw new UserInOtherOrganizationsException;
            }

            $user->delete();
        });
    }
}
