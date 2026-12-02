<?php

namespace App\Http\Resources\Web\User;

use App\Http\Resources\Web\WebResource;
use App\Models\User;
use App\Support\Formatters;
use App\Support\UserRemovalRules;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * @mixin User
 */
class UserListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var User $actor */
        $actor = $request->user();
        $role = $this->currentOrgRoleName();
        $canDelete = $actor->can('delete', $this->resource);
        $canRemove = $actor->can('removeFromOrganization', $this->resource);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'isCurrentUser' => $this->id === $actor->id,
            'isOAuth' => (bool) $this->resource->getAttribute('oauth_identities_exists'),
            'isSuperAdmin' => $this->isSuperAdmin(),
            'role' => $role !== null ? Str::headline($role) : null,
            'active' => $this->isActive(),
            'createdAt' => Formatters::humanDate($this->created_at),
            'createdAgo' => $this->created_at?->diffForHumans(),
            'deleteBlockedReason' => $canDelete ? UserRemovalRules::deleteBlockedReason($actor, $this->resource) : null,
            'removeBlockedReason' => $canRemove ? UserRemovalRules::removeBlockedReason($this->resource) : null,
            'can' => [
                'copyInvitationLink' => $actor->can('copyInvitationLink', $this->resource),
                'update' => $actor->can('update', $this->resource),
                'removeFromOrganization' => $canRemove,
                'delete' => $canDelete,
            ],
        ];
    }
}
