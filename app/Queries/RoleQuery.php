<?php

namespace App\Queries;

use Illuminate\Database\Eloquent\Builder;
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
}
