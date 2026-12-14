<?php

namespace App\Http\Resources\Web\Configuration;

use App\Http\Resources\Web\Ability\AbilityResource;
use App\Http\Resources\Web\WebResource;
use Illuminate\Http\Request;
use Silber\Bouncer\Database\Role;

/**
 * A role of the roles screen, as RoleQuery::withMemberCounts() loads it.
 *
 * @property Role $resource
 */
class RoleResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $name = (string) $this->resource->name;
        $title = (string) ($this->resource->title ?? '');
        $abilities = $this->resource->abilities->map(fn ($ability) => (string) $ability->getAttribute('name'));

        return [
            'id' => (int) $this->resource->getKey(),
            'name' => $name,
            'title' => $title !== '' ? $title : $name,
            'builtIn' => (bool) $this->resource->getAttribute('built_in'),
            'abilities' => AbilityResource::badges($abilities),
            'abilityValues' => $abilities->values()->all(),
            'members' => (int) $this->resource->getAttribute('members_count'),
            'can' => [
                'update' => $request->user()->can('update', $this->resource),
                'delete' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
