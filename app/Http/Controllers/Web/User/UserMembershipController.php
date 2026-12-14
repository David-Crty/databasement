<?php

namespace App\Http\Controllers\Web\User;

use App\Actions\User\AssignUserToOrganizationAction;
use App\Actions\User\DeleteUserMembershipAction;
use App\Exceptions\User\LastOrganizationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\User\CreateUserMembershipRequest;
use App\Http\Requests\Web\User\DeleteUserMembershipRequest;
use App\Http\Toast;
use App\Models\User;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;

/**
 * A user's membership of the current organization.
 */
class UserMembershipController extends Controller
{
    public function store(CreateUserMembershipRequest $request, CurrentOrganization $organization): RedirectResponse
    {
        AssignUserToOrganizationAction::run($request->member(), $organization->model(), $request->role());

        Toast::success(__('User added to organization.'));

        return to_route('users.index');
    }

    public function destroy(DeleteUserMembershipRequest $request, User $user, CurrentOrganization $organization): RedirectResponse
    {
        try {
            DeleteUserMembershipAction::run($user, $organization->model());
        } catch (LastOrganizationException) {
            Toast::error(__('This user only belongs to this organization. Removing them would leave them without access.'));

            return back();
        }

        Toast::success(__('User removed from organization.'));

        return back();
    }
}
