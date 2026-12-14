<?php

namespace App\Http\Requests\Web\User;

use App\Http\Requests\Web\User\Concerns\SavesUser;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class CreateUserRequest extends FormRequest
{
    use SavesUser;

    public function authorize(): bool
    {
        return $this->user()->can('create', User::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            ...$this->roleAndAbilityRules(),
        ];
    }

    public function email(): string
    {
        return (string) $this->validated('email');
    }

    public function superAdmin(): bool
    {
        return $this->requestedSuperAdmin() ?? false;
    }
}
