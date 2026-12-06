<?php

namespace App\Http\Requests\Web\Auth;

use App\Http\Requests\Web\Auth\Concerns\ResolvesInvitation;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Accept an invitation by choosing a password.
 */
class UpdateInvitationRequest extends FormRequest
{
    use ResolvesInvitation;

    /**
     * The token is the credential: one that invites nobody is a 404.
     */
    public function authorize(): bool
    {
        $this->invitedUser();

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ];
    }

    public function password(): string
    {
        return (string) $this->validated('password');
    }
}
