<?php

namespace App\Http\Resources\Web\ApiToken;

use App\Enums\Ability;
use App\Http\Resources\Web\Ability\AbilityResource;
use App\Http\Resources\Web\WebResource;
use App\Models\User;
use App\Support\Formatters;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * @mixin PersonalAccessToken
 */
class ApiTokenResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var User|null $owner */
        $owner = $this->tokenable;
        $followsUser = in_array('*', $this->abilities ?? [], true);
        $ownerRole = $owner?->currentOrgRoleName();

        return [
            'id' => $this->id,
            'name' => $this->name,
            // A full-access token can do whatever its user can, so it shows
            // the user's current abilities.
            'followsUser' => $followsUser,
            'abilities' => AbilityResource::badges($followsUser ? ($owner !== null ? Ability::heldBy($owner) : []) : ($this->abilities ?? [])),
            'owner' => $owner !== null ? [
                'name' => $owner->name,
                'role' => $ownerRole !== null ? Str::headline($ownerRole) : null,
            ] : null,
            'createdAt' => Formatters::humanDate($this->created_at),
            'lastUsedAt' => Formatters::humanDate($this->last_used_at),
            'can' => [
                'delete' => $request->user()->can('delete', $this->resource),
            ],
        ];
    }
}
