<?php

namespace App\Http\Requests\Web\Organization;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UpdateCurrentOrganizationRequest extends FormRequest
{
    /**
     * A member may switch to an organization they belong to, a super admin to
     * any of them.
     */
    public function authorize(): bool
    {
        /** @var User $user */
        $user = $this->user();
        $organization = Organization::query()->whereKey($this->string('organization_id')->toString())->first();

        return $organization !== null
            && ($user->isSuperAdmin() || $user->belongsToOrganization($organization));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'organization_id' => ['required', 'string'],
        ];
    }

    public function organization(): Organization
    {
        return Organization::query()->whereKey($this->string('organization_id')->toString())->firstOrFail();
    }
}
