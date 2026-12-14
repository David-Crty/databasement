<?php

namespace App\Http\Controllers\Web\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Settings\ShowTwoFactorRequest;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Actions\DisableTwoFactorAuthentication;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

/**
 * The two-factor page. Enabling, confirming, disabling and the recovery codes
 * go to Fortify's endpoints; the setup key and the codes are fetched from
 * them as JSON, so they never sit in the page props or the browser history.
 */
class TwoFactorController extends Controller
{
    public function show(ShowTwoFactorRequest $request, DisableTwoFactorAuthentication $disable): Response
    {
        $user = $request->account();

        // A setup left unconfirmed is dropped when the page is opened, so it never half-protects the account.
        if (! $request->isPartialReload() && Fortify::confirmsTwoFactorAuthentication() && is_null($user->two_factor_confirmed_at)) {
            $disable($user);
        }

        return Inertia::render('settings/two-factor', [
            'twoFactorEnabled' => $user->hasEnabledTwoFactorAuthentication(),
            'requiresConfirmation' => Features::optionEnabled(Features::twoFactorAuthentication(), 'confirm'),
        ]);
    }
}
