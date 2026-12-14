<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateOrganizationMergeRequest;
use App\Http\Toast;
use App\Jobs\MergeOrganizationJob;
use App\Models\Organization;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;

class OrganizationMergeController extends Controller
{
    public function store(CreateOrganizationMergeRequest $request, Organization $organization, CurrentOrganization $current): RedirectResponse
    {
        $current->leave($organization);

        MergeOrganizationJob::dispatch($organization->id, $request->destinationId(), $request->user()->id);

        Toast::success(__('Organization merge queued. It will complete shortly.'));

        return back();
    }
}
