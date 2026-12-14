<?php

namespace App\Queries;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Silber\Bouncer\Database\Role;

class RoleQuery
{
    /**
     * The roles a user can be given in an organization: every global role
     * definition, in creation order, with the abilities each grants.
     *
     * @return Builder<Role>
     */
    public static function assignable(): Builder
    {
        return Role::query()->with('abilities')->orderBy('id');
    }

    /**
     * The roles screen: every role with its abilities and `members_count`,
     * the distinct users holding it across all organizations (roles are
     * global, so this is the application-wide membership).
     *
     * @return Builder<Role>
     */
    public static function withMemberCounts(): Builder
    {
        return self::assignable()->addSelect([
            'members_count' => DB::table('assigned_roles')
                ->selectRaw('count(distinct entity_id)')
                ->whereColumn('assigned_roles.role_id', 'roles.id')
                ->where('entity_type', (new User)->getMorphClass()),
        ]);
    }
}
