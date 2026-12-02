<?php

namespace App\Http\Controllers\Web\Agent;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Agent\CreateAgentRequest;
use App\Http\Requests\Web\Agent\DeleteAgentRequest;
use App\Http\Requests\Web\Agent\ListAgentsRequest;
use App\Http\Requests\Web\Agent\ShowAgentFormRequest;
use App\Http\Requests\Web\Agent\UpdateAgentRequest;
use App\Http\Resources\Web\Agent\AgentListItemResource;
use App\Http\Toast;
use App\Models\Agent;
use App\Queries\AgentQuery;
use App\Services\CurrentOrganization;
use App\Support\AgentInstallCommands;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AgentController extends Controller
{
    public function index(ListAgentsRequest $request): Response
    {
        return Inertia::render('agent/index', [
            'agents' => fn () => AgentListItemResource::collection(
                AgentQuery::buildFromParams($request->search(), $request->sortColumn(), $request->sortDirection())
                    ->paginate(10)
                    ->withQueryString()
            ),
            'filters' => $request->filters(),
            'can' => [
                'create' => $request->user()->can('create', Agent::class),
            ],
        ]);
    }

    public function create(ShowAgentFormRequest $request): Response
    {
        return Inertia::render('agent/create');
    }

    /**
     * The token and its install snippets are flashed: shown once, on the
     * agents list, and never kept in the history.
     */
    public function store(CreateAgentRequest $request, CurrentOrganization $organization): RedirectResponse
    {
        $agent = Agent::create(['name' => $request->name(), 'organization_id' => $organization->id()]);

        Inertia::flash('agentToken', AgentInstallCommands::for($agent->createToken('agent')->plainTextToken));
        Toast::success(__('Agent created successfully!'));

        return to_route('agents.index');
    }

    public function edit(ShowAgentFormRequest $request, Agent $agent): Response
    {
        return Inertia::render('agent/edit', [
            'agent' => ['id' => $agent->id, 'name' => $agent->name],
        ]);
    }

    public function update(UpdateAgentRequest $request, Agent $agent): RedirectResponse
    {
        $agent->update(['name' => $request->name()]);

        Toast::success(__('Agent updated successfully!'));

        return to_route('agents.index');
    }

    public function destroy(DeleteAgentRequest $request, Agent $agent): RedirectResponse
    {
        $agent->delete();

        Toast::success(__('Agent deleted successfully!'));

        return back();
    }
}
