<?php

namespace App\Http\Requests\Web\User\Concerns;

use App\Enums\Ability;
use App\Queries\RoleQuery;
use Silber\Bouncer\Database\Role;

/**
 * The fields shared by inviting and editing a user: the role in the current
 * organization, the direct abilities, and the super admin flag.
 */
trait SavesUser
{
    /**
     * Role names a user may be given: every global role definition.
     *
     * @return list<string>
     */
    protected function roleNames(): array
    {
        return array_values(RoleQuery::assignable()->get()->map(fn (Role $role) => (string) $role->name)->all());
    }

    /**
     * @return array<string, mixed>
     */
    protected function roleAndAbilityRules(): array
    {
        return [
            'role' => ['required', 'string', 'in:'.implode(',', $this->roleNames())],
            'abilities' => ['array'],
            'abilities.*' => ['in:'.implode(',', Ability::names())],
            'super_admin' => ['boolean'],
        ];
    }

    public function name(): string
    {
        return (string) $this->validated('name');
    }

    public function role(): string
    {
        return (string) $this->validated('role');
    }

    /**
     * The direct abilities, which only a manage-users holder may set (null
     * leaves them as they are). That holder can already reach every ability
     * by assigning the Admin role, so this adds no privilege, even to itself.
     *
     * @return list<string>|null
     */
    public function abilities(): ?array
    {
        if (! $this->user()->can(Ability::ManageUsers->value)) {
            return null;
        }

        /** @var list<string> $abilities */
        $abilities = array_values($this->validated('abilities', []));

        return $abilities;
    }

    /**
     * Only a super admin may grant or revoke the flag (null leaves it).
     */
    protected function requestedSuperAdmin(): ?bool
    {
        return $this->user()->isSuperAdmin() ? $this->boolean('super_admin') : null;
    }
}
