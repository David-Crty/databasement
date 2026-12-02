<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Actions\Role\CreateRoleAction;
use App\Actions\Role\DeleteRoleAction;
use App\Actions\Role\UpdateRoleAction;
use App\Exceptions\Role\RoleInUseException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateRoleRequest;
use App\Http\Requests\Web\Configuration\DeleteRoleRequest;
use App\Http\Requests\Web\Configuration\ListRolesRequest;
use App\Http\Requests\Web\Configuration\UpdateRoleRequest;
use App\Http\Resources\Web\Ability\AbilityResource;
use App\Http\Resources\Web\Configuration\RoleResource;
use App\Http\Toast;
use App\Queries\RoleQuery;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;
use Silber\Bouncer\Database\Role;

/**
 * The global role definitions and their abilities. Roles are shared across
 * organizations; only their assignment to users is per organization (on the
 * users screen).
 */
class RoleController extends Controller
{
    public function index(ListRolesRequest $request): Response
    {
        return Inertia::render('configuration/roles', [
            'roles' => fn () => RoleResource::list(RoleQuery::withMemberCounts()->get()),
            'abilityGroups' => AbilityResource::groups(),
            'can' => [
                'create' => $request->user()->can('create', Role::class),
            ],
        ]);
    }

    public function store(CreateRoleRequest $request): RedirectResponse
    {
        CreateRoleAction::run($request->roleName(), $request->title(), $request->abilities());

        Toast::success(__('Role created.'));

        return back();
    }

    public function update(UpdateRoleRequest $request, Role $role): RedirectResponse
    {
        UpdateRoleAction::run($role, $request->title(), $request->abilities());

        Toast::success(__('Role updated.'));

        return back();
    }

    public function destroy(DeleteRoleRequest $request, Role $role): RedirectResponse
    {
        try {
            DeleteRoleAction::run($role);
        } catch (RoleInUseException) {
            Toast::error(__('This role is still assigned to users. Give them another role before deleting it.'));

            return back();
        }

        Toast::success(__('Role deleted.'));

        return back();
    }
}
