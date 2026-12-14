<?php

namespace App\Http\Requests\Web\ApiToken;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Http\FormRequest;
use Laravel\Sanctum\PersonalAccessToken;

class DeleteApiTokenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->token());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function token(): PersonalAccessToken
    {
        /** @var PersonalAccessToken */
        return $this->route('token');
    }

    protected function failedAuthorization(): void
    {
        throw new AuthorizationException(__('You are not authorized to revoke this token.'));
    }
}
