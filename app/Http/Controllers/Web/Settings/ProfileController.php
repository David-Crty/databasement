<?php

namespace App\Http\Controllers\Web\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Settings\DeleteProfileRequest;
use App\Http\Requests\Web\Settings\ShowProfileRequest;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * The profile page. Saving it goes to Fortify's profile information endpoint.
 */
class ProfileController extends Controller
{
    public function edit(ShowProfileRequest $request): Response
    {
        return Inertia::render('settings/profile');
    }

    /**
     * Delete the account and sign out. The servers, backups and snapshots the
     * user created stay with the organization.
     */
    public function destroy(DeleteProfileRequest $request): HttpResponse
    {
        $user = $request->account();

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $user->delete();

        $request->session()->flash('status', __('Your account has been deleted.'));
        Inertia::clearHistory();

        return Inertia::location(route('login'));
    }
}
