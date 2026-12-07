<?php

namespace App\Http\Requests\Web\Dashboard;

use App\Enums\BackupJobStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ShowDashboardRequest extends FormRequest
{
    /**
     * Every member sees the dashboard of their organization.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'status' => ['nullable', Rule::in(['all', ...array_column(BackupJobStatus::cases(), 'value')])],
        ];
    }

    /**
     * The status the "Latest Jobs" card is filtered on, null for all.
     */
    public function jobStatus(): ?BackupJobStatus
    {
        return BackupJobStatus::tryFrom((string) $this->validated('status', 'all'));
    }

    /**
     * @return array{status: string}
     */
    public function filters(): array
    {
        return ['status' => $this->jobStatus()->value ?? 'all'];
    }
}
