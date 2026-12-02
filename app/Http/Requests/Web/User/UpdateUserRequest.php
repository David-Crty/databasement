<?php

namespace App\Http\Requests\Web\User;

use App\Http\Requests\Web\User\Concerns\SavesUser;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    use SavesUser;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->editedUser());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $user = $this->editedUser();

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => $user->isOAuth() ? [] : ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            ...$this->roleAndAbilityRules(),
        ];
    }

    public function editedUser(): User
    {
        /** @var User */
        return $this->route('user');
    }

    /**
     * The new email, or null for an SSO user, whose email the provider manages.
     */
    public function email(): ?string
    {
        return $this->editedUser()->isOAuth() ? null : (string) $this->validated('email');
    }

    public function superAdmin(): ?bool
    {
        return $this->requestedSuperAdmin();
    }
}
