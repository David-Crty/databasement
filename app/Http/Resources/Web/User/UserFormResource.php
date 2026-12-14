<?php

namespace App\Http\Resources\Web\User;

use App\Http\Resources\Web\WebResource;
use App\Models\User;
use App\Services\CurrentOrganization;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A user as the edit form starts from, with their role and direct abilities
 * in the current organization.
 *
 * @mixin User
 */
class UserFormResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $organization = app(CurrentOrganization::class)->model();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            // The assigned role, so a custom role is not downgraded on save.
            'role' => $this->roleNameIn($organization) ?? 'member',
            'abilities' => $this->directAbilitiesIn($organization),
            'superAdmin' => $this->isSuperAdmin(),
            'isOAuth' => $this->isOAuth(),
            'active' => $this->isActive(),
            'joinedAt' => Formatters::humanDate($this->invitation_accepted_at),
        ];
    }
}
