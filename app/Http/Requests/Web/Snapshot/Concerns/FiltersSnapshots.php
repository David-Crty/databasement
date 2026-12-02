<?php

namespace App\Http\Requests\Web\Snapshot\Concerns;

use App\Enums\BackupJobStatus;
use App\Enums\DatabaseType;
use App\Http\Requests\Web\Concerns\ListsRecords;
use App\Models\Snapshot;
use App\Queries\SnapshotQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Validation\Rule;

/**
 * The filters of the snapshot list, shared by the page and by the bulk
 * deletion of "every snapshot matching the filters". The parameter names are
 * the ones notification links and other pages already use.
 */
trait FiltersSnapshots
{
    use ListsRecords;

    /**
     * @return array<string, mixed>
     */
    protected function snapshotFilterRules(): array
    {
        return [
            ...$this->listRules(),
            'statusFilter' => ['nullable', Rule::enum(BackupJobStatus::class)],
            'serverFilter' => ['nullable', 'string', 'max:26'],
            'dbTypeFilter' => ['nullable', Rule::enum(DatabaseType::class)],
            'flagFilter' => ['nullable', 'in:missing,locked'],
            // Links sent before the flag filter existed.
            'fileMissing' => ['nullable'],
        ];
    }

    /**
     * @return list<string>
     */
    protected function sortableColumns(): array
    {
        return ['status', 'duration_ms', 'file_size', 'created_at'];
    }

    /**
     * @return array<string, string>
     */
    protected function filterValues(): array
    {
        return [
            'statusFilter' => (string) $this->validated('statusFilter', ''),
            'serverFilter' => (string) $this->validated('serverFilter', ''),
            'dbTypeFilter' => (string) $this->validated('dbTypeFilter', ''),
            'flagFilter' => $this->flagFilter(),
        ];
    }

    private function flagFilter(): string
    {
        $flag = (string) $this->validated('flagFilter', '');

        return $flag === '' && $this->validated('fileMissing') !== null ? 'missing' : $flag;
    }

    /**
     * @return Builder<Snapshot>
     */
    public function filteredQuery(): Builder
    {
        $filters = $this->filterValues();

        return SnapshotQuery::buildFromParams(
            search: $this->search() ?: null,
            statusFilter: $filters['statusFilter'] ?: 'all',
            serverFilter: $filters['serverFilter'] ?: null,
            dbTypeFilter: $filters['dbTypeFilter'] ?: null,
            flagFilter: $filters['flagFilter'] ?: null,
            sortColumn: $this->sortColumn(),
            sortDirection: $this->sortDirection(),
        );
    }
}
