<?php

use App\Enums\Ability;
use App\Models\Agent;
use App\Models\User;
use Inertia\Support\SessionKey;
use Inertia\Testing\AssertableInertia as Assert;

describe('index', function () {
    test('lists the user\'s own tokens with what each may do', function () {
        $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();
        $user->createToken('Scoped Token', [Ability::RunBackups->value]);
        $this->travel(1)->minute();
        $user->createToken('Full Token');
        User::factory()->create()->createToken('Someone else\'s');

        $response = $this->actingAs($user)
            ->get(route('api-tokens.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('api-token/index')
                ->has('tokens', 2)
                ->where('tokens.0.name', 'Full Token')
                ->where('tokens.0.followsUser', true)
                // A full-access token shows its user's current abilities.
                ->where('tokens.0.abilities', [['value' => 'run-backups', 'label' => Ability::RunBackups->label()]])
                ->where('tokens.0.can.delete', true)
                ->where('tokens.1.name', 'Scoped Token')
                ->where('tokens.1.followsUser', false)
                // A scoped token may only carry abilities its user holds.
                ->has('abilityGroups', 1)
                ->where('abilityGroups.0.abilities.0.value', 'run-backups')
            );

        exportPageFixture($response);
    });

    test('a super admin sees every user\'s tokens with their owner', function () {
        $admin = User::factory()->superAdmin()->create(['name' => 'Alice']);
        User::factory()->create(['name' => 'Bob'])->createToken('Bob Token');

        $this->actingAs($admin)
            ->get(route('api-tokens.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('tokens', 1)
                ->where('tokens.0.owner', ['name' => 'Bob', 'role' => 'Viewer'])
                ->where('tokens.0.can.delete', true)
            );
    });

    test('an org admin only sees their own tokens', function () {
        $orgAdmin = User::factory()->create(['role' => 'admin']);
        User::factory()->create()->createToken('Bob Token');

        $this->actingAs($orgAdmin)
            ->get(route('api-tokens.index'))
            ->assertInertia(fn (Assert $page) => $page->has('tokens', 0));
    });
});

describe('store', function () {
    test('a token following its user is flashed once and authenticates the API', function () {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->post(route('api-tokens.store'), ['name' => 'CI', 'full_access' => true])
            ->assertRedirect(route('api-tokens.index'));

        $response->assertInertiaFlash('apiToken');
        $plainText = session(SessionKey::FLASH_DATA)['apiToken'];
        expect($user->tokens()->where('name', 'CI')->firstOrFail()->can('*'))->toBeTrue();

        auth()->forgetGuards();
        $this->withHeader('Authorization', 'Bearer '.$plainText)
            ->getJson(route('api.database-servers.index'))
            ->assertOk();
    });

    test('a scoped token carries only the selected abilities', function () {
        $user = User::factory()->withAbilities([Ability::RunBackups->value, Ability::DownloadSnapshots->value])->create();

        $this->actingAs($user)->post(route('api-tokens.store'), [
            'name' => 'Scoped',
            'full_access' => false,
            'abilities' => [Ability::RunBackups->value],
        ]);

        $token = $user->tokens()->where('name', 'Scoped')->firstOrFail();
        expect($token->can('*'))->toBeFalse()
            ->and($token->can(Ability::RunBackups->value))->toBeTrue()
            ->and($token->can(Ability::DownloadSnapshots->value))->toBeFalse();
    });

    test('without manage-users, a token cannot be scoped to it, nor to an unknown ability', function () {
        $user = User::factory()->withAllAbilitiesExcept(Ability::ManageUsers->value)->create();

        $this->actingAs($user)
            ->post(route('api-tokens.store'), ['name' => 'Escalated', 'full_access' => false, 'abilities' => [Ability::ManageUsers->value, 'not-an-ability']])
            ->assertSessionHasErrors(['abilities.0', 'abilities.1']);

        expect($user->tokens()->exists())->toBeFalse();
    });

    test('a token that does not say whether it follows its user is not created', function () {
        $user = User::factory()->withAbilities([Ability::RunBackups->value])->create();

        $this->actingAs($user)
            ->post(route('api-tokens.store'), ['name' => 'Scoped', 'abilities' => [Ability::RunBackups->value]])
            ->assertSessionHasErrors('full_access');

        expect($user->tokens()->exists())->toBeFalse();
    });

    test('a name is required', function () {
        $this->actingAs(User::factory()->create())
            ->post(route('api-tokens.store'), ['name' => ''])
            ->assertSessionHasErrors('name');
    });
});

describe('destroy', function () {
    test('a user revokes their own token', function () {
        $user = User::factory()->create();
        $token = $user->createToken('Mine')->accessToken;

        $this->actingAs($user)
            ->delete(route('api-tokens.destroy', $token->id))
            ->assertInertiaFlash('toast.type', 'success');

        expect($user->tokens()->exists())->toBeFalse();
    });

    test('a user cannot revoke another user\'s token', function () {
        $token = User::factory()->create()->createToken('Theirs')->accessToken;

        $this->actingAs(User::factory()->create())
            ->delete(route('api-tokens.destroy', $token->id))
            ->assertForbidden();

        expect($token->fresh())->not->toBeNull();
    });

    test('a super admin revokes any user\'s token', function () {
        $token = User::factory()->create()->createToken('Theirs')->accessToken;

        $this->actingAs(User::factory()->superAdmin()->create())
            ->delete(route('api-tokens.destroy', $token->id));

        expect($token->fresh())->toBeNull();
    });

    test('an agent token is never revoked here', function () {
        $token = Agent::factory()->create()->createToken('agent')->accessToken;

        $this->actingAs(User::factory()->superAdmin()->create())
            ->delete(route('api-tokens.destroy', $token->id))
            ->assertForbidden();
    });
});
