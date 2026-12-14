<?php

use App\Actions\User\CompleteUserInvitationAction;
use App\Exceptions\User\InvitationNotPendingException;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

test('an invitation is accepted once: the first password is kept', function () {
    $token = Str::random(64);
    $user = User::factory()->create(['password' => null, 'invitation_token' => $token, 'invitation_accepted_at' => null]);

    expect(CompleteUserInvitationAction::run($token, 'firstpassword')->is($user))->toBeTrue();
    expect(fn () => CompleteUserInvitationAction::run($token, 'secondpassword'))->toThrow(InvitationNotPendingException::class);

    $user->refresh();
    expect($user->invitation_token)->toBeNull()
        ->and($user->invitation_accepted_at)->not->toBeNull()
        ->and(Hash::check('firstpassword', $user->password))->toBeTrue();
});
