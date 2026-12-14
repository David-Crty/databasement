<?php

use App\Enums\Ability;
use App\Models\Agent;
use App\Models\DatabaseServer;
use App\Models\Organization;
use App\Models\User;
use Inertia\Support\SessionKey;
use Inertia\Testing\AssertableInertia as Assert;

function agentManager(): User
{
    return User::factory()->withAbilities([Ability::ManageAgents->value])->create();
}

describe('index', function () {
    test('any member lists the agents with their status, version and servers', function () {
        config(['app.version' => 'v1.9.0']);
        $outdated = Agent::factory()->online()->create(['name' => 'Old Agent', 'version' => '1.8.2']);
        DatabaseServer::factory()->create(['agent_id' => $outdated->id]);
        Agent::factory()->create(['name' => 'Unused Agent']);

        $response = $this->actingAs(User::factory()->withAbilities([])->create())
            ->get(route('agents.index', ['sort' => 'name', 'direction' => 'asc']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('agent/index')
                ->where('can.create', false)
                ->has('agents.data', 2)
                ->where('agents.data.0.name', 'Old Agent')
                ->where('agents.data.0.status', 'online')
                ->where('agents.data.0.version', ['status' => 'outdated', 'label' => 'v1.8.2', 'needsUpdate' => true, 'serverVersion' => 'v1.9.0'])
                ->where('agents.data.0.serverCount', 1)
                ->where('agents.data.0.can', ['update' => false, 'delete' => false])
                ->where('agents.data.1.status', 'never')
                ->where('agents.data.1.lastHeartbeatAt', null)
            );

        exportPageFixture($response);
    });

    test('manage-agents may add, edit and delete', function () {
        Agent::factory()->online()->create(['version' => '1.9.3']);

        $response = $this->actingAs(agentManager())
            ->get(route('agents.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.create', true)
                ->where('agents.data.0.can', ['update' => true, 'delete' => true])
            );

        exportPageFixture($response, 'manager');
    });

    test('the search filters by name, and another organization\'s agents are not listed', function () {
        Agent::factory()->create(['name' => 'Production Agent']);
        Agent::factory()->create(['name' => 'Staging Agent']);
        Agent::factory()->create(['name' => 'Production Elsewhere', 'organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(User::factory()->create())
            ->get(route('agents.index', ['search' => 'Production']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('agents.data', 1)
                ->where('agents.data.0.name', 'Production Agent')
            );
    });

    test('an unknown sort column is rejected', function () {
        $this->actingAs(User::factory()->create())
            ->get(route('agents.index', ['sort' => 'organization_id']))
            ->assertSessionHasErrors('sort');
    });
});

describe('create', function () {
    test('manage-agents creates an agent and gets its token with install snippets once', function () {
        $response = $this->actingAs(agentManager())->get(route('agents.create'))->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('agent/create'));
        exportPageFixture($response);

        $this->post(route('agents.store'), ['name' => 'My Agent'])
            ->assertRedirect(route('agents.index'))
            ->assertInertiaFlash('toast.type', 'success')
            ->assertInertiaFlash('agentToken');

        $agent = Agent::where('name', 'My Agent')->firstOrFail();
        expect($agent->tokens)->toHaveCount(1)
            ->and(session(SessionKey::FLASH_DATA)['agentToken']['envVars'])->toContain('DATABASEMENT_AGENT_TOKEN=');
    });

    test('without manage-agents, creating an agent is forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageAgents->value)->create())
            ->get(route('agents.create'))
            ->assertForbidden();

        $this->post(route('agents.store'), ['name' => 'X'])->assertForbidden();
        expect(Agent::exists())->toBeFalse();
    });

    test('a name is required', function () {
        $this->actingAs(agentManager())
            ->post(route('agents.store'), ['name' => ''])
            ->assertSessionHasErrors('name');
    });
});

describe('edit', function () {
    test('manage-agents renames an agent', function () {
        $agent = Agent::factory()->create(['name' => 'Old Name']);

        $response = $this->actingAs(agentManager())
            ->get(route('agents.edit', $agent))
            ->assertInertia(fn (Assert $page) => $page->component('agent/edit')->where('agent', ['id' => $agent->id, 'name' => 'Old Name']));
        exportPageFixture($response);

        $this->put(route('agents.update', $agent), ['name' => 'New Name'])
            ->assertRedirect(route('agents.index'))
            ->assertInertiaFlash('toast.type', 'success');

        expect($agent->fresh()->name)->toBe('New Name');
    });

    test('without manage-agents, editing an agent is forbidden', function () {
        $agent = Agent::factory()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageAgents->value)->create())
            ->get(route('agents.edit', $agent))
            ->assertForbidden();

        $this->put(route('agents.update', $agent), ['name' => 'X'])->assertForbidden();
    });

    test('another organization\'s agent is not found', function () {
        $agent = Agent::factory()->create(['organization_id' => Organization::factory()->create()->id]);

        $this->actingAs(agentManager())->get(route('agents.edit', $agent))->assertNotFound();
        $this->delete(route('agents.destroy', $agent))->assertNotFound();
        $this->post(route('agent-tokens.store', $agent))->assertNotFound();
    });
});

describe('destroy', function () {
    test('manage-agents deletes an agent, unlinking its servers', function () {
        $agent = Agent::factory()->create();
        $server = DatabaseServer::factory()->create(['agent_id' => $agent->id]);

        $this->actingAs(agentManager())
            ->delete(route('agents.destroy', $agent))
            ->assertInertiaFlash('toast.type', 'success');

        expect(Agent::find($agent->id))->toBeNull()
            ->and($server->fresh()->agent_id)->toBeNull();
    });

    test('without manage-agents, deleting an agent is forbidden', function () {
        $agent = Agent::factory()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageAgents->value)->create())
            ->delete(route('agents.destroy', $agent))
            ->assertForbidden();

        expect($agent->fresh())->not->toBeNull();
    });
});
