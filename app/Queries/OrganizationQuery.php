<?php

namespace App\Queries;

use App\Models\Organization;
use App\Models\Scopes\OrganizationScope;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class OrganizationQuery
{
    /**
     * The organizations screen: super admins see every organization, other
     * members only the ones they belong to, so the page never discloses other
     * tenants' names or counts. Counts span every organization's resources.
     *
     * @return Builder<Organization>
     */
    public static function visibleTo(User $user): Builder
    {
        return Organization::query()
            ->withCount([
                'users',
                'databaseServers' => fn ($query) => $query->withoutGlobalScope(OrganizationScope::class),
                'volumes' => fn ($query) => $query->withoutGlobalScope(OrganizationScope::class),
                'agents' => fn ($query) => $query->withoutGlobalScope(OrganizationScope::class),
            ])
            ->when(
                ! $user->isSuperAdmin(),
                fn (Builder $query) => $query->whereIn('id', $user->organizations()->pluck('organizations.id')),
            )
            ->orderByDesc('is_default')
            ->orderBy('name');
    }
}
