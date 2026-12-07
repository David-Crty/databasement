<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\Organization;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Move everything of an organization into another, then delete it. Deleting
 * the source is what the policy guards (never the default organization).
 */
class CreateOrganizationMergeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->source());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'destination_id' => [
                'required',
                'string',
                Rule::exists('organizations', 'id'),
                Rule::notIn([$this->source()->id]),
            ],
        ];
    }

    public function source(): Organization
    {
        /** @var Organization */
        return $this->route('organization');
    }

    public function destinationId(): string
    {
        return (string) $this->validated('destination_id');
    }
}
