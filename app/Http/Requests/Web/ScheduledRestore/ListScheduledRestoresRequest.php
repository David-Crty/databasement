<?php

namespace App\Http\Requests\Web\ScheduledRestore;

use App\Enums\DatabaseType;
use App\Http\Requests\Web\Concerns\ListsRecords;
use App\Models\ScheduledRestore;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListScheduledRestoresRequest extends FormRequest
{
    use ListsRecords;

    /**
     * Every member lists the scheduled restores of their organization.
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
            ...$this->listRules(),
            'enabledFilter' => ['nullable', 'in:0,1'],
            'sourceServerFilter' => ['nullable', 'string', 'max:26'],
            'targetServerFilter' => ['nullable', 'string', 'max:26'],
            'dbTypeFilter' => ['nullable', Rule::enum(DatabaseType::class)],
        ];
    }

    protected function sortableColumns(): array
    {
        return ['name'];
    }

    protected function defaultSortColumn(): string
    {
        return 'name';
    }

    protected function defaultSortDirection(): string
    {
        return 'asc';
    }

    /**
     * @return array<string, string>
     */
    protected function filterValues(): array
    {
        return [
            'enabledFilter' => (string) $this->validated('enabledFilter', ''),
            'sourceServerFilter' => (string) $this->validated('sourceServerFilter', ''),
            'targetServerFilter' => (string) $this->validated('targetServerFilter', ''),
            'dbTypeFilter' => (string) $this->validated('dbTypeFilter', ''),
        ];
    }

    /**
     * @return Builder<ScheduledRestore>
     */
    public function filteredQuery(): Builder
    {
        $search = $this->search();
        $filters = $this->filterValues();

        return ScheduledRestore::query()
            ->with(['sourceServer', 'targetServer', 'backupSchedule', 'lastRestore.job'])
            ->whereHas('targetServer')
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search) {
                $query->whereRaw('name LIKE ?', ['%'.$search.'%'])
                    ->orWhereRaw('schema_name LIKE ?', ['%'.$search.'%']);
            }))
            ->when($filters['enabledFilter'] !== '', fn (Builder $query) => $query->where('enabled', (bool) $filters['enabledFilter']))
            ->when($filters['sourceServerFilter'] !== '', fn (Builder $query) => $query->where('source_server_id', $filters['sourceServerFilter']))
            ->when($filters['targetServerFilter'] !== '', fn (Builder $query) => $query->where('target_server_id', $filters['targetServerFilter']))
            ->when($filters['dbTypeFilter'] !== '', fn (Builder $query) => $query->whereHas('targetServer', fn (Builder $query) => $query->whereRaw('database_type = ?', [$filters['dbTypeFilter']])))
            ->orderBy($this->sortColumn(), $this->sortDirection());
    }
}
