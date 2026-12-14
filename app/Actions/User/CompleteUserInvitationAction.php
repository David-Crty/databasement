<?php

namespace App\Actions\User;

use App\Exceptions\User\InvitationNotPendingException;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

/**
 * Accepts a pending invitation: the invited user chooses a password, and the
 * token is spent.
 */
class CompleteUserInvitationAction
{
    use AsFake, AsObject;

    /**
     * @throws InvitationNotPendingException when the token invites nobody anymore
     */
    public function handle(string $token, string $password): User
    {
        return DB::transaction(function () use ($token, $password): User {
            $user = User::query()
                ->where('invitation_token', $token)
                ->whereNull('invitation_accepted_at')
                ->lockForUpdate()
                ->first();

            if ($user === null) {
                throw new InvitationNotPendingException;
            }

            $user->update([
                'password' => $password,
                'invitation_token' => null,
                'invitation_accepted_at' => now(),
            ]);

            return $user;
        });
    }
}
