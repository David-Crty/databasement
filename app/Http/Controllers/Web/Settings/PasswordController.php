<?php

namespace App\Http\Controllers\Web\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Settings\ShowPasswordRequest;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The password page. Saving it goes to Fortify's password endpoint.
 */
class PasswordController extends Controller
{
    public function edit(ShowPasswordRequest $request): Response
    {
        return Inertia::render('settings/password');
    }
}
