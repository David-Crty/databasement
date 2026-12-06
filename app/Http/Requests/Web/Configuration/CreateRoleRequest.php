<?php

namespace App\Http\Requests\Web\Configuration;

use App\Http\Requests\Web\Configuration\Concerns\SavesRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Silber\Bouncer\Database\Role;

class CreateRoleRequest extends FormRequest
{
    use SavesRole;

    public function authorize(): bool
    {
        return $this->user()->can('create', Role::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->roleRules();
    }

    /**
     * The role's unique machine name, slugged from its title.
     */
    public function roleName(): string
    {
        $base = Str::slug($this->title()) ?: 'role';
        $name = $base;
        $suffix = 2;

        while (Role::query()->where('name', $name)->exists()) {
            $name = $base.'-'.$suffix;
            $suffix++;
        }

        return $name;
    }
}
