<?php

namespace App\Http\Requests\Web\Configuration;

use App\Http\Requests\Web\Configuration\Concerns\SavesRole;
use Illuminate\Foundation\Http\FormRequest;
use Silber\Bouncer\Database\Role;

class UpdateRoleRequest extends FormRequest
{
    use SavesRole;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->role());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->roleRules();
    }

    public function role(): Role
    {
        /** @var Role */
        return $this->route('role');
    }
}
