<?php

namespace App\Http\Controllers\Web\User;

use App\Actions\User\CreateUserAction;
use App\Actions\User\DeleteUserAction;
use App\Actions\User\UpdateUserAction;
use App\Exceptions\User\LastSuperAdminException;
use App\Exceptions\User\UserInOtherOrganizationsException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\User\CreateUserRequest;
use App\Http\Requests\Web\User\DeleteUserRequest;
use App\Http\Requests\Web\User\ListUsersRequest;
use App\Http\Requests\Web\User\ShowUserFormRequest;
use App\Http\Requests\Web\User\UpdateUserRequest;
use App\Http\Resources\Web\Ability\AbilityResource;
use App\Http\Resources\Web\User\RoleOptionResource;
use App\Http\Resources\Web\User\UserFormResource;
use App\Http\Resources\Web\User\UserListItemResource;
use App\Http\Toast;
use App\Models\Organization;
use App\Models\User;
use App\Queries\RoleQuery;
use App\Queries\UserQuery;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(ListUsersRequest $request, CurrentOrganization $organization): Response
    {
        return Inertia::render('user/index', [
            'users' => fn () => UserListItemResource::collection(
                UserQuery::buildFromParams(
                    $organization->model(),
                    $request->search(),
                    $request->role(),
                    $request->status(),
                    $request->sortColumn(),
                    $request->sortDirection(),
                )->paginate(15)->withQueryString()
            ),
            'filters' => $request->filters(),
            'roleOptions' => fn () => RoleOptionResource::list(RoleQuery::assignable()->get()),
            'statusOptions' => [
                ['value' => 'active', 'label' => __('Active')],
                ['value' => 'pending', 'label' => __('Pending')],
            ],
            'can' => [
                'create' => $request->user()->can('create', User::class),
            ],
        ]);
    }

    public function create(ShowUserFormRequest $request, CurrentOrganization $organization): Response
    {
        $canAddExisting = Organization::count() > 1 && $request->user()->can('manageOrgMembership', User::class);

        return Inertia::render('user/create', [
            ...$this->formProps(),
            'availableUsers' => fn () => $canAddExisting
                ? UserQuery::outside($organization->model())->get()
                    ->map(fn (User $user) => ['value' => $user->id, 'label' => "{$user->name} ({$user->email})"])
                    ->all()
                : [],
            'can' => [...$this->formPermissions($request), 'addExisting' => $canAddExisting],
        ]);
    }

    /**
     * The invitation link is flashed: shown once, on the users list, and
     * never kept in the history.
     */
    public function store(CreateUserRequest $request, CurrentOrganization $organization): RedirectResponse
    {
        $user = CreateUserAction::run(
            $organization->model(),
            $request->name(),
            $request->email(),
            $request->role(),
            $request->abilities(),
            $request->superAdmin(),
        );

        Inertia::flash('invitationUrl', $user->getInvitationUrl());
        Toast::success(__('User created successfully!'));

        return to_route('users.index');
    }

    public function edit(ShowUserFormRequest $request, User $user): Response
    {
        return Inertia::render('user/edit', [
            ...$this->formProps(),
            'user' => new UserFormResource($user),
            'can' => $this->formPermissions($request),
        ]);
    }

    public function update(UpdateUserRequest $request, User $user, CurrentOrganization $organization): RedirectResponse
    {
        try {
            UpdateUserAction::run(
                $user,
                $organization->model(),
                $request->name(),
                $request->email(),
                $request->role(),
                $request->abilities(),
                $request->superAdmin(),
            );
        } catch (LastSuperAdminException) {
            Toast::error(__('Cannot change role. At least one super administrator is required.'));

            return back();
        }

        Toast::success(__('User updated successfully!'));

        return to_route('users.index');
    }

    public function destroy(DeleteUserRequest $request, User $user): RedirectResponse
    {
        try {
            DeleteUserAction::run($user, $request->user()->isSuperAdmin());
        } catch (LastSuperAdminException) {
            Toast::error(__('This is the only super admin account. It cannot be deleted.'));

            return back();
        } catch (UserInOtherOrganizationsException) {
            Toast::error(__('This user belongs to multiple organizations. Remove them from this organization instead.'));

            return back();
        }

        Toast::success(__('User deleted successfully.'));

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function formProps(): array
    {
        return [
            'roles' => fn () => RoleOptionResource::list(RoleQuery::assignable()->get()),
            'abilityGroups' => fn () => AbilityResource::groups(),
        ];
    }

    /**
     * @return array{superAdmin: bool, manageAbilities: bool}
     */
    private function formPermissions(ShowUserFormRequest $request): array
    {
        return [
            'superAdmin' => $request->user()->isSuperAdmin(),
            'manageAbilities' => $request->user()->can('manage-users'),
        ];
    }
}
