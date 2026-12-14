<?php

namespace App\Http\Requests\Web\Configuration;

use Illuminate\Foundation\Http\FormRequest;

/**
 * The application settings: viewable by every member, read-only without
 * DatabaseServerPolicy@manageAdminer.
 */
class ShowApplicationConfigurationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
