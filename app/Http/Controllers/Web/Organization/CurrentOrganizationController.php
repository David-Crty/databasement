<?php

namespace App\Http\Controllers\Web\Organization;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Organization\UpdateCurrentOrganizationRequest;
use App\Services\CurrentOrganization;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CurrentOrganizationController extends Controller
{
    /**
     * Every page shows data of the current organization, so switching reloads
     * the app on the dashboard.
     */
    public function update(UpdateCurrentOrganizationRequest $request, CurrentOrganization $currentOrganization): Response
    {
        $currentOrganization->switchTo($request->organization());

        return Inertia::location(route('dashboard'));
    }
}
