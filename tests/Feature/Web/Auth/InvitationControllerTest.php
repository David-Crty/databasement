<?php

use App\Actions\User\CompleteUserInvitationAction;
use App\Exceptions\User\InvitationNotPendingException;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

function invitedUser(array $attributes = []): User
{
    return User::factory()->create([
        'name' => 'Invited User',
        'email' => 'invited@example.com',
        'password' => null,
        'invitation_token' => Str::random(64),
        'invitation_accepted_at' => null,
        ...$attributes,
    ]);
}

describe('show', function () {
    test('greets the invited user, even with registration closed', function () {
        User::factory()->create();
        $user = invitedUser();

        $response = $this->get(route('invitation.accept', $user->invitation_token))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/accept-invitation')
                ->where('token', $user->invitation_token)
                ->where('user', ['name' => 'Invited User', 'email' => 'invited@example.com'])
            );

        exportPageFixture($response);
    });

    test('an unknown token is not found', function () {
        $this->get(route('invitation.accept', 'invalid-token'))->assertNotFound();
    });

    test('an accepted invitation is not found', function () {
        $user = invitedUser(['invitation_accepted_at' => now()]);

        $this->get(route('invitation.accept', $user->invitation_token))->assertNotFound();
    });
});

describe('update', function () {
    test('sets the password, signs the user in and opens the dashboard', function () {
        $user = invitedUser();

        $this->put(route('invitation.update', $user->invitation_token), [
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])
            ->assertRedirect(route('dashboard'))
            ->assertInertiaFlash('toast.type', 'success');

        // The dashboard is an Inertia page: the toast reaches it.
        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/index')
                ->hasFlash('toast.message', 'Welcome! Your account is ready.')
            );

        $user->refresh();
        expect($user->invitation_token)->toBeNull()
            ->and($user->invitation_accepted_at)->not->toBeNull()
            ->and(Hash::check('newpassword123', $user->password))->toBeTrue();
        $this->assertAuthenticatedAs($user);
    });

    test('the password must be confirmed and at least 8 characters', function (string $password, string $confirmation) {
        $user = invitedUser();

        $this->put(route('invitation.update', $user->invitation_token), ['password' => $password, 'password_confirmation' => $confirmation])
            ->assertSessionHasErrors('password');

        expect($user->fresh()->password)->toBeNull();
        $this->assertGuest();
    })->with([
        'mismatch' => ['newpassword123', 'differentpassword'],
        'too short' => ['short', 'short'],
    ]);

    test('an accepted invitation cannot be accepted a second time', function () {
        $user = invitedUser();
        $token = $user->invitation_token;

        $this->put(route('invitation.update', $token), ['password' => 'newpassword123', 'password_confirmation' => 'newpassword123']);
        auth()->logout();

        $this->put(route('invitation.update', $token), ['password' => 'otherpassword123', 'password_confirmation' => 'otherpassword123'])
            ->assertNotFound();

        expect(Hash::check('newpassword123', $user->fresh()->password))->toBeTrue();
    });

    test('an invitation accepted meanwhile sends the user to the login page', function () {
        $user = invitedUser();
        CompleteUserInvitationAction::shouldRun()->andThrow(new InvitationNotPendingException);

        $this->put(route('invitation.update', $user->invitation_token), ['password' => 'newpassword123', 'password_confirmation' => 'newpassword123'])
            ->assertRedirect(route('login'))
            ->assertInertiaFlash('toast.type', 'error');

        $this->assertGuest();
    });

    test('a revoked invitation cannot be accepted', function () {
        $user = invitedUser();
        $token = $user->invitation_token;
        $user->update(['invitation_token' => Str::random(64)]);

        $this->put(route('invitation.update', $token), ['password' => 'newpassword123', 'password_confirmation' => 'newpassword123'])
            ->assertNotFound();

        expect($user->fresh()->password)->toBeNull();
    });
});
