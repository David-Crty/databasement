<?php

namespace App\Http\Requests\Web\Configuration;

use Illuminate\Foundation\Http\FormRequest;
use Silber\Bouncer\Database\Role;

/**
 * RolePolicy@delete keeps the built-in roles.
 */
class DeleteRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->role());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function role(): Role
    {
        /** @var Role */
        return $this->route('role');
    }
}
