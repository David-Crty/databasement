<?php

namespace App\Actions\User;

use App\Exceptions\User\LastOrganizationException;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

/**
 * Removes a user from an organization, as long as they keep another one.
 */
class DeleteUserMembershipAction
{
    use AsFake, AsObject;

    /**
     * @throws LastOrganizationException when it is the user's only organization
     */
    public function handle(User $user, Organization $organization): void
    {
        DB::transaction(function () use ($user, $organization): void {
            User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();

            if ($user->organizations()->whereKeyNot($organization->getKey())->doesntExist()) {
                throw new LastOrganizationException;
            }

            $user->organizations()->detach($organization->getKey());
        });
    }
}
