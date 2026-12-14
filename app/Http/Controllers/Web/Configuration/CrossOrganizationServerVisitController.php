<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateCrossOrganizationServerVisitRequest;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;

class CrossOrganizationServerVisitController extends Controller
{
    /**
     * The server page is scoped to the current organization, so the super
     * admin switches to the server's one first.
     */
    public function store(CreateCrossOrganizationServerVisitRequest $request, CurrentOrganization $current): RedirectResponse
    {
        $server = $request->databaseServer();

        $current->switchTo($server->organization);

        return to_route('database-servers.show', $server);
    }
}
