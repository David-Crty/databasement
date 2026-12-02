<?php

namespace App\Http\Controllers\Web\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Auth\ShowInvitationRequest;
use App\Http\Requests\Web\Auth\UpdateInvitationRequest;
use App\Http\Resources\Web\Auth\InvitedUserResource;
use App\Http\Toast;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class InvitationController extends Controller
{
    public function show(ShowInvitationRequest $request): Response
    {
        return Inertia::render('auth/accept-invitation', [
            'token' => $request->token(),
            'user' => new InvitedUserResource($request->invitedUser()),
        ]);
    }

    /**
     * Accepting sets the password and signs the user in.
     */
    public function update(UpdateInvitationRequest $request): RedirectResponse
    {
        $user = $request->invitedUser();

        $user->update([
            'password' => $request->password(),
            'invitation_token' => null,
            'invitation_accepted_at' => now(),
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        Toast::success(__('Welcome! Your account is ready.'));

        return to_route('dashboard');
    }
}
