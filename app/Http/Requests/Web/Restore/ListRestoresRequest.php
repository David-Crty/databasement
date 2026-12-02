<?php

namespace App\Http\Requests\Web\Restore;

use App\Enums\BackupJobStatus;
use App\Enums\DatabaseType;
use App\Http\Requests\Web\Concerns\ListsRecords;
use App\Http\Requests\Web\Concerns\OpensLinkedJob;
use App\Models\Restore;
use App\Queries\RestoreQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListRestoresRequest extends FormRequest
{
    use ListsRecords, OpensLinkedJob;

    /**
     * Every member lists the restores of their organization.
     */
    public function authorize(): bool
    {
        return $this->mayOpenLinkedJob();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->listRules(),
            ...$this->linkedJobRules(),
            'statusFilter' => ['nullable', Rule::enum(BackupJobStatus::class)],
            'sourceServerFilter' => ['nullable', 'string', 'max:26'],
            'targetServerFilter' => ['nullable', 'string', 'max:26'],
            'dbTypeFilter' => ['nullable', Rule::enum(DatabaseType::class)],
        ];
    }

    protected function sortableColumns(): array
    {
        return ['status', 'duration_ms', 'created_at'];
    }

    /**
     * @return array<string, string>
     */
    protected function filterValues(): array
    {
        return [
            'statusFilter' => (string) $this->validated('statusFilter', ''),
            'sourceServerFilter' => (string) $this->validated('sourceServerFilter', ''),
            'targetServerFilter' => (string) $this->validated('targetServerFilter', ''),
            'dbTypeFilter' => (string) $this->validated('dbTypeFilter', ''),
        ];
    }

    /**
     * @return Builder<Restore>
     */
    public function filteredQuery(): Builder
    {
        $filters = $this->filterValues();

        return RestoreQuery::buildFromParams(
            search: $this->search() ?: null,
            statusFilter: $filters['statusFilter'] ?: 'all',
            sourceServerFilter: $filters['sourceServerFilter'] ?: null,
            targetServerFilter: $filters['targetServerFilter'] ?: null,
            dbTypeFilter: $filters['dbTypeFilter'] ?: null,
            sortColumn: $this->sortColumn(),
            sortDirection: $this->sortDirection(),
        );
    }
}
