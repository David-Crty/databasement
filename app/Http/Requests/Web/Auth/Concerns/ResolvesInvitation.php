<?php

namespace App\Http\Requests\Web\Auth\Concerns;

use App\Models\User;

trait ResolvesInvitation
{
    /**
     * The user the token still invites, read on every request, so a pending
     * invitation is what grants the password change.
     */
    public function invitedUser(): User
    {
        $user = User::query()
            ->where('invitation_token', $this->token())
            ->whereNull('invitation_accepted_at')
            ->first();

        if (! $user) {
            abort(404, __('Invalid or expired invitation link.'));
        }

        return $user;
    }

    public function token(): string
    {
        return (string) $this->route('token');
    }
}
