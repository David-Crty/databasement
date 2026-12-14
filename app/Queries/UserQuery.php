<?php

namespace App\Queries;

use App\Models\Organization;
use App\Models\User;
use App\Support\Formatters;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;

class UserQuery
{
    private const ALLOWED_SORT_COLUMNS = ['name', 'email', 'created_at'];

    /**
     * The users index: the organization's members, searched by name or
     * email, filtered by their role there and by invitation status.
     *
     * @return Builder<User>
     */
    public static function buildFromParams(
        Organization $organization,
        string $search = '',
        string $role = '',
        string $status = '',
        string $sortColumn = 'created_at',
        string $sortDirection = 'desc'
    ): Builder {
        return User::query()
            ->whereRelation('organizations', 'organization_id', $organization->id)
            ->with('organizations')
            ->withExists('oauthIdentities')
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")))
            ->when($role !== '', fn (Builder $query) => $query->whereExists(fn (QueryBuilder $query) => $query
                ->from('assigned_roles')
                ->join('roles', 'roles.id', '=', 'assigned_roles.role_id')
                ->whereColumn('assigned_roles.entity_id', 'users.id')
                ->where('assigned_roles.entity_type', (new User)->getMorphClass())
                ->where('assigned_roles.scope', $organization->id)
                ->where('roles.name', $role)))
            ->when($status === 'active', fn (Builder $query) => $query->whereNotNull('invitation_accepted_at'))
            ->when($status === 'pending', fn (Builder $query) => $query->whereNull('invitation_accepted_at'))
            ->orderBy(Formatters::sortColumn($sortColumn, self::ALLOWED_SORT_COLUMNS), Formatters::sortDirection($sortDirection));
    }

    /**
     * Users who could be added to the organization: everyone not yet in it.
     *
     * @return Builder<User>
     */
    public static function outside(Organization $organization): Builder
    {
        return User::query()
            ->whereDoesntHave('organizations', fn (Builder $query) => $query->where('organizations.id', $organization->id))
            ->orderBy('name');
    }
}
