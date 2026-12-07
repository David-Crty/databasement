<?php

namespace App\Http\Requests\Web\User;

use App\Http\Requests\Web\User\Concerns\SavesUser;
use App\Models\User;
use App\Services\CurrentOrganization;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Add an existing user to the current organization.
 */
class CreateUserMembershipRequest extends FormRequest
{
    use SavesUser;

    public function authorize(): bool
    {
        return $this->user()->can('manageOrgMembership', User::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'role' => ['required', 'string', 'in:'.implode(',', $this->roleNames())],
        ];
    }

    /**
     * @return list<Closure(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isEmpty() && $this->member()->belongsToOrganization(app(CurrentOrganization::class)->model())) {
                    $validator->errors()->add('user_id', __('This user is already a member of this organization.'));
                }
            },
        ];
    }

    public function member(): User
    {
        return User::query()->findOrFail($this->integer('user_id'));
    }
}
