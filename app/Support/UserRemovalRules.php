<?php

namespace App\Support;

use App\Models\User;

/**
 * Why a user may not be deleted or removed from the current organization,
 * beyond what UserPolicy allows. Shown before confirming and checked by the
 * delete and remove requests; DeleteUserAction and DeleteUserMembershipAction
 * enforce the same rules.
 */
class UserRemovalRules
{
    public static function deleteBlockedReason(User $actor, User $target): ?string
    {
        if ($target->isSuperAdmin() && User::where('super_admin', true)->count() === 1) {
            return __('This is the only super admin account. It cannot be deleted.');
        }

        if (! $actor->isSuperAdmin() && self::organizationCount($target) > 1) {
            return __('This user belongs to multiple organizations. Remove them from this organization instead.');
        }

        return null;
    }

    public static function removeBlockedReason(User $target): ?string
    {
        if (self::organizationCount($target) <= 1) {
            return __('This user only belongs to this organization. Removing them would leave them without access.');
        }

        return null;
    }

    private static function organizationCount(User $user): int
    {
        return $user->relationLoaded('organizations') ? $user->organizations->count() : $user->organizations()->count();
    }
}
