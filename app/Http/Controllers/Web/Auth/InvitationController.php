<?php

namespace App\Http\Controllers\Web\Auth;

use App\Actions\User\CompleteUserInvitationAction;
use App\Exceptions\User\InvitationNotPendingException;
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
        try {
            $user = CompleteUserInvitationAction::run($request->token(), $request->password());
        } catch (InvitationNotPendingException) {
            Toast::error(__('Invalid or expired invitation link.'));

            return to_route('login');
        }

        Auth::login($user);
        $request->session()->regenerate();

        Toast::success(__('Welcome! Your account is ready.'));

        return to_route('dashboard');
    }
}
