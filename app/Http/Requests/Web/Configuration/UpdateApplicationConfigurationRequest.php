<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The global Adminer switch, which only super admins may change.
 */
class UpdateApplicationConfigurationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manageAdminer', DatabaseServer::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'adminer_enabled' => ['required', 'boolean'],
        ];
    }

    public function adminerEnabled(): bool
    {
        return $this->boolean('adminer_enabled');
    }
}
