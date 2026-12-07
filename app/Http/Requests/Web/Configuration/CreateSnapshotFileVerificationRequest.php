<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\BackupSchedule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Check now, rather than at its cron, that the current organization's
 * snapshot files still exist on their volumes.
 */
class CreateSnapshotFileVerificationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manageSettings', BackupSchedule::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
