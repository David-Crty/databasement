<?php

namespace App\Http\Requests\Web\User;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class ShowUserInvitationLinkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('copyInvitationLink', $this->invitedUser());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function invitedUser(): User
    {
        /** @var User */
        return $this->route('user');
    }
}
