<?php

namespace App\Http\Requests\Web\Configuration;

use Illuminate\Foundation\Http\FormRequest;

/**
 * The backup settings and schedules: viewable by every member, read-only
 * without manage-backup-settings.
 */
class ShowBackupConfigurationRequest extends FormRequest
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
