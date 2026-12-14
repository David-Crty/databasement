<?php

namespace App\Http\Requests\Web\User;

use App\Models\User;
use App\Support\UserRemovalRules;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Remove a user from the current organization.
 */
class DeleteUserMembershipRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('removeFromOrganization', $this->member());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    /**
     * @return list<Closure(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $reason = UserRemovalRules::removeBlockedReason($this->member());

                if ($reason !== null) {
                    $validator->errors()->add('user', $reason);
                }
            },
        ];
    }

    public function member(): User
    {
        /** @var User */
        return $this->route('user');
    }
}
