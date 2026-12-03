<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateOrganizationRequest;
use App\Http\Requests\Web\Configuration\DeleteOrganizationRequest;
use App\Http\Requests\Web\Configuration\ListOrganizationsRequest;
use App\Http\Requests\Web\Configuration\UpdateOrganizationRequest;
use App\Http\Resources\Web\Configuration\CrossOrganizationServerResource;
use App\Http\Resources\Web\Configuration\OrganizationListItemResource;
use App\Http\Toast;
use App\Jobs\DeleteOrganizationJob;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Queries\CrossOrganizationServerQuery;
use App\Queries\OrganizationQuery;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationController extends Controller
{
    /**
     * `servers` feeds the servers-across-organizations dialog: loaded only
     * when the dialog asks for it, and only for super admins.
     */
    public function index(ListOrganizationsRequest $request): Response
    {
        $user = $request->user();
        $acrossOrganizations = $user->can('viewAcrossOrganizations', DatabaseServer::class);

        return Inertia::render('configuration/organizations', [
            'organizations' => fn () => OrganizationListItemResource::list(OrganizationQuery::visibleTo($user)->get()),
            'servers' => Inertia::optional(fn () => $acrossOrganizations
                ? CrossOrganizationServerResource::collection(
                    CrossOrganizationServerQuery::build($request->serverSearch())->paginate(10)->withQueryString()
                )
                : null),
            'can' => [
                'create' => $user->can('create', Organization::class),
                'viewServersAcrossOrganizations' => $acrossOrganizations,
            ],
        ]);
    }

    public function store(CreateOrganizationRequest $request): RedirectResponse
    {
        Organization::create(['name' => $request->name()]);

        Toast::success(__('Organization created.'));

        return back();
    }

    public function update(UpdateOrganizationRequest $request, Organization $organization): RedirectResponse
    {
        $organization->update(['name' => $request->name()]);

        Toast::success(__('Organization updated.'));

        return back();
    }

    public function destroy(DeleteOrganizationRequest $request, Organization $organization, CurrentOrganization $current): RedirectResponse
    {
        $current->leave($organization);

        DeleteOrganizationJob::dispatch($organization->id, $request->user()->id, $request->keepFiles());

        Toast::success(__('Organization deletion queued. It will complete shortly.'));

        return back();
    }
}
