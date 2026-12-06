<?php

namespace App\Http\Requests\Web\BackupJob;

use App\Models\BackupJob;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Read a job's logs. Jobs carry no organization scope: a member of the job's
 * organization may read it from any current organization (a notification
 * link opened elsewhere), anyone else is refused by the view policy.
 */
class ShowBackupJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('view', $this->job());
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

    /**
     * The job with what the logs modal shows, read past the organization
     * scopes (the view policy has already checked membership).
     */
    public function jobWithContext(): BackupJob
    {
        return $this->job()->load([
            'snapshot' => fn ($query) => $query->withoutGlobalScopes(),
            'snapshot.databaseServer' => fn ($query) => $query->withoutGlobalScopes(),
            'snapshot.files.volume' => fn ($query) => $query->withoutGlobalScopes(),
            'snapshot.triggeredBy',
            'restore' => fn ($query) => $query->withoutGlobalScopes(),
            'restore.snapshot' => fn ($query) => $query->withoutGlobalScopes(),
            'restore.snapshot.databaseServer' => fn ($query) => $query->withoutGlobalScopes(),
            'restore.snapshot.files.volume' => fn ($query) => $query->withoutGlobalScopes(),
            'restore.targetServer' => fn ($query) => $query->withoutGlobalScopes(),
            'restore.triggeredBy',
        ]);
    }
}
