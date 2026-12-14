<?php

use App\Enums\Ability;
use App\Models\Agent;
use App\Models\User;
use App\Support\AgentInstallCommands;
use Inertia\Support\SessionKey;

test('manage-agents regenerates the token, revoking the current one', function () {
    $agent = Agent::factory()->create();
    $old = $agent->createToken('agent')->accessToken;

    $this->actingAs(User::factory()->withAbilities([Ability::ManageAgents->value])->create())
        ->from(route('agents.edit', $agent))
        ->post(route('agent-tokens.store', $agent))
        ->assertRedirect(route('agents.edit', $agent))
        ->assertInertiaFlash('agentToken');

    expect($old->fresh())->toBeNull()
        ->and($agent->fresh()->tokens)->toHaveCount(1)
        ->and(session(SessionKey::FLASH_DATA)['agentToken']['token'])->toContain('|');
});

test('without manage-agents, regenerating the token is forbidden', function () {
    $agent = Agent::factory()->create();
    $agent->createToken('agent');

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageAgents->value)->create())
        ->post(route('agent-tokens.store', $agent))
        ->assertForbidden();

    expect($agent->fresh()->tokens)->toHaveCount(1);
});

test('the install snippets pin the agent to the server version', function (?string $appVersion, string $imageTag, string $chartFlag) {
    config(['app.version' => $appVersion]);

    $install = AgentInstallCommands::for('secret-token');

    expect($install['docker'])->toContain("davidcrty/databasement:{$imageTag}")
        ->and($install['dockerCompose'])->toContain("davidcrty/databasement:{$imageTag}")
        ->and($install['helm'])->toContain("agents.main.token.value='secret-token'");

    $chartFlag === ''
        ? expect($install['helm'])->not->toContain('--version')
        : expect($install['helm'])->toContain($chartFlag);
})->with([
    'release' => ['v1.9.2', '1.9', '--version 1.9.2'],
    'untagged build' => [null, '1', ''],
]);
