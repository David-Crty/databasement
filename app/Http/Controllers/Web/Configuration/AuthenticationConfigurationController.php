<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\ShowAuthenticationConfigurationRequest;
use App\Http\Resources\Web\Configuration\EnvironmentVariables;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticationConfigurationController extends Controller
{
    public function show(ShowAuthenticationConfigurationRequest $request): Response
    {
        return Inertia::render('configuration/authentication', [
            'environment' => EnvironmentVariables::authentication(),
        ]);
    }
}
