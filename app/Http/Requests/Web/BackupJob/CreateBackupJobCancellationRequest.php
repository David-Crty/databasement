<?php

namespace App\Http\Requests\Web\BackupJob;

use App\Models\BackupJob;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Cancel a backup or restore in progress. A job that finished meanwhile is
 * answered with a message rather than refused, as long as the user may see it.
 */
class CreateBackupJobCancellationRequest extends FormRequest
{
    public function authorize(): bool
    {
        $job = $this->job();

        return $job->status->isInProgress()
            ? $this->user()->can('cancel', $job)
            : $this->user()->can('view', $job);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function job(): BackupJob
    {
        /** @var BackupJob */
        return $this->route('backupJob');
    }
}
