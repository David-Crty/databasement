<?php

namespace App\Http\Resources\Web\Configuration;

use App\Http\Resources\Web\WebResource;
use App\Models\Organization;
use Illuminate\Http\Request;

/**
 * An organization of the organizations screen, as OrganizationQuery::visibleTo()
 * loads it.
 *
 * @mixin Organization
 */
class OrganizationListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'isDefault' => (bool) $this->is_default,
            'usersCount' => (int) $this->resource->getAttribute('users_count'),
            'databaseServersCount' => (int) $this->resource->getAttribute('database_servers_count'),
            'volumesCount' => (int) $this->resource->getAttribute('volumes_count'),
            'agentsCount' => (int) $this->resource->getAttribute('agents_count'),
            'can' => [
                'update' => $request->user()->can('update', $this->resource),
                'delete' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
