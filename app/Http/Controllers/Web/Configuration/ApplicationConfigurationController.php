<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Facades\AppConfig;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\ShowApplicationConfigurationRequest;
use App\Http\Requests\Web\Configuration\UpdateApplicationConfigurationRequest;
use App\Http\Resources\Web\Configuration\EnvironmentVariables;
use App\Http\Toast;
use App\Models\DatabaseServer;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ApplicationConfigurationController extends Controller
{
    public function edit(ShowApplicationConfigurationRequest $request): Response
    {
        return Inertia::render('configuration/application', [
            'environment' => EnvironmentVariables::application(),
            'settings' => [
                'adminerEnabled' => (bool) AppConfig::get('app.adminer_enabled'),
            ],
            'can' => [
                'manage' => $request->user()->can('manageAdminer', DatabaseServer::class),
            ],
        ]);
    }

    public function update(UpdateApplicationConfigurationRequest $request): RedirectResponse
    {
        AppConfig::set('app.adminer_enabled', $request->adminerEnabled());

        Toast::success(__('Application configuration saved.'));

        return back();
    }
}
