<?php

namespace App\Http\Resources\Web\User;

use App\Http\Resources\Web\Ability\AbilityResource;
use App\Http\Resources\Web\WebResource;
use Illuminate\Http\Request;
use Silber\Bouncer\Database\Role;

/**
 * A role card of the user form: the role and the abilities it grants.
 *
 * @property Role $resource
 */
class RoleOptionResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $name = (string) $this->resource->name;
        $title = (string) ($this->resource->title ?? '');

        return [
            'value' => $name,
            'label' => $title !== '' ? $title : $name,
            'abilities' => AbilityResource::badges($this->resource->abilities->map(fn ($ability) => (string) $ability->getAttribute('name'))),
        ];
    }
}
