<?php

namespace App\Http\Requests\Web\User;

use App\Models\User;
use App\Support\UserRemovalRules;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class DeleteUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->deletedUser());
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
                $reason = UserRemovalRules::deleteBlockedReason($this->user(), $this->deletedUser());

                if ($reason !== null) {
                    $validator->errors()->add('user', $reason);
                }
            },
        ];
    }

    public function deletedUser(): User
    {
        /** @var User */
        return $this->route('user');
    }
}
