<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Enums\BackupJobStatus;
use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ShowDatabaseServerRequest extends FormRequest
{
    /**
     * Every member of the owning organization views a server; another
     * organization's server is a 404 from route model binding.
     */
    public function authorize(): bool
    {
        return $this->user()->can('view', $this->databaseServer());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'jobStatus' => ['nullable', Rule::in(['all', ...array_column(BackupJobStatus::cases(), 'value')])],
        ];
    }

    public function databaseServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->route('server');
    }

    /**
     * The status the latest jobs are filtered on, null for all of them.
     */
    public function jobStatus(): ?BackupJobStatus
    {
        return BackupJobStatus::tryFrom((string) $this->validated('jobStatus', 'all'));
    }
}
