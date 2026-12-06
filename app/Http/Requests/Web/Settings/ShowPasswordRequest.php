<?php

namespace App\Http\Requests\Web\Settings;

use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;

class ShowPasswordRequest extends FormRequest
{
    /**
     * OAuth-only users don't have a password to change.
     */
    public function authorize(): Response
    {
        /** @var User $user */
        $user = $this->user();

        return $user->isOAuth()
            ? Response::deny(__('Password settings are not available for OAuth users.'))
            : Response::allow();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
