<?php

namespace App\Http\Controllers\Web\Agent;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Agent\CreateAgentTokenRequest;
use App\Models\Agent;
use App\Support\AgentInstallCommands;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class AgentTokenController extends Controller
{
    /**
     * Revoke the agent's token and issue a new one, flashed with its install
     * snippets.
     */
    public function store(CreateAgentTokenRequest $request, Agent $agent): RedirectResponse
    {
        $agent->tokens()->delete();

        Inertia::flash('agentToken', AgentInstallCommands::for($agent->createToken('agent')->plainTextToken));

        return back();
    }
}
