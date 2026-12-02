<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Http\Requests\Web\Concerns\ListsRecords;
use App\Models\DatabaseServer;
use App\Queries\DatabaseServerQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListDatabaseServersRequest extends FormRequest
{
    use ListsRecords;

    /**
     * Every member lists the database servers of their organization.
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
            'dbTypeFilter' => ['nullable', Rule::enum(DatabaseType::class)],
        ];
    }

    protected function sortableColumns(): array
    {
        return ['name', 'host', 'database_type', 'created_at'];
    }

    /**
     * @return array<string, string>
     */
    protected function filterValues(): array
    {
        return [
            'dbTypeFilter' => (string) $this->validated('dbTypeFilter', ''),
        ];
    }

    /**
     * @return Builder<DatabaseServer>
     */
    public function filteredQuery(): Builder
    {
        return DatabaseServerQuery::buildFromParams(
            search: $this->search() ?: null,
            dbTypeFilter: $this->filterValues()['dbTypeFilter'] ?: null,
            sortColumn: $this->sortColumn(),
            sortDirection: $this->sortDirection(),
        );
    }
}
