<?php

namespace App\Http\Requests\Web\Settings;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class DeleteProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * An OAuth user has no password to confirm the deletion with.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->account()->isOAuth()
            ? []
            : ['password' => ['required', 'string', 'current_password']];
    }

    public function account(): User
    {
        /** @var User */
        return $this->user();
    }
}
