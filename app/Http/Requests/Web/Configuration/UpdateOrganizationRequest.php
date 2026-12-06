<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\Organization;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * OrganizationPolicy@update keeps the default organization's name.
 */
class UpdateOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->organization());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('organizations', 'name')->ignore($this->organization()->id)],
        ];
    }

    public function organization(): Organization
    {
        /** @var Organization */
        return $this->route('organization');
    }

    public function name(): string
    {
        return (string) $this->validated('name');
    }
}
