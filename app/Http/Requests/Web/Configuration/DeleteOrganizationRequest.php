<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\Organization;
use Illuminate\Foundation\Http\FormRequest;

/**
 * OrganizationPolicy@delete keeps the default organization.
 */
class DeleteOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->organization());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'keep_files' => ['boolean'],
        ];
    }

    public function organization(): Organization
    {
        /** @var Organization */
        return $this->route('organization');
    }

    /**
     * Delete only the records and leave the backup files on the storage.
     */
    public function keepFiles(): bool
    {
        return $this->boolean('keep_files');
    }
}
