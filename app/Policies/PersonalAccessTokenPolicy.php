<?php

namespace App\Policies;

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Users' API tokens. Agent tokens belong to agents and are never managed here.
 */
class PersonalAccessTokenPolicy
{
    /**
     * A user revokes their own tokens; a super admin revokes any user's.
     */
    public function delete(User $user, PersonalAccessToken $token): bool
    {
        if ($token->tokenable_type !== $user->getMorphClass()) {
            return false;
        }

        return $user->isSuperAdmin() || (string) $token->tokenable_id === (string) $user->id;
    }
}
