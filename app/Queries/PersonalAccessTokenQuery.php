<?php

namespace App\Queries;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Laravel\Sanctum\PersonalAccessToken;

class PersonalAccessTokenQuery
{
    /**
     * The users' API tokens a user may see: their own, or every user's for a
     * super admin. Newest first, with their owner.
     *
     * @return Builder<PersonalAccessToken>
     */
    public static function visibleTo(User $user): Builder
    {
        return PersonalAccessToken::query()
            ->with('tokenable')
            ->where('tokenable_type', $user->getMorphClass())
            ->when(! $user->isSuperAdmin(), fn (Builder $query) => $query->where('tokenable_id', $user->id))
            ->latest();
    }
}
