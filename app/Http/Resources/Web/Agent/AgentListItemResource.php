<?php

namespace App\Http\Resources\Web\Agent;

use App\Http\Resources\Web\WebResource;
use App\Models\Agent;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * @mixin Agent
 */
class AgentListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'status' => $this->connectionStatus(),
            'version' => [
                'status' => $this->versionStatus(),
                'label' => $this->versionLabel(),
                'needsUpdate' => $this->needsUpdate(),
                'serverVersion' => Agent::serverVersion(),
            ],
            'serverCount' => (int) $this->resource->getAttribute('database_servers_count'),
            'lastHeartbeatAt' => Formatters::humanDate($this->last_heartbeat_at),
            'lastHeartbeatAgo' => $this->last_heartbeat_at?->diffForHumans(),
            'createdAt' => Formatters::humanDate($this->created_at),
            'createdAgo' => $this->created_at?->diffForHumans(),
            'can' => [
                'update' => $request->user()->can('update', $this->resource),
                'delete' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
