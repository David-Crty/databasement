<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\BackupSchedule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Run the expired snapshots cleanup now rather than at its cron.
 */
class CreateSnapshotCleanupRequest extends FormRequest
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
