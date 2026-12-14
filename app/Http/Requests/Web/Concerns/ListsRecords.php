<?php

namespace App\Http\Requests\Web\Concerns;

/**
 * The search, sort and page query parameters of an index page. The page's
 * request lists its sortable columns; anything else in the URL fails
 * validation instead of reaching the query builder.
 */
trait ListsRecords
{
    /**
     * @return list<string>
     */
    abstract protected function sortableColumns(): array;

    protected function defaultSortColumn(): string
    {
        return 'created_at';
    }

    /**
     * @return 'asc'|'desc'
     */
    protected function defaultSortDirection(): string
    {
        return 'desc';
    }

    /**
     * @return array<string, mixed>
     */
    protected function listRules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:255'],
            'sort' => ['nullable', 'string', 'in:'.implode(',', $this->sortableColumns())],
            'direction' => ['nullable', 'string', 'in:asc,desc'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function search(): string
    {
        return (string) $this->validated('search', '');
    }

    public function sortColumn(): string
    {
        return (string) ($this->validated('sort') ?? $this->defaultSortColumn());
    }

    /**
     * @return 'asc'|'desc'
     */
    public function sortDirection(): string
    {
        return ($this->validated('direction') ?? $this->defaultSortDirection()) === 'asc' ? 'asc' : 'desc';
    }

    /**
     * The filters as the page shows them back: `values` holds the search and
     * any filter the page adds through filterValues().
     *
     * @return array{values: array<string, string>, sort: array{column: string, direction: 'asc'|'desc'}}
     */
    public function filters(): array
    {
        return [
            'values' => ['search' => $this->search(), ...$this->filterValues()],
            'sort' => ['column' => $this->sortColumn(), 'direction' => $this->sortDirection()],
        ];
    }

    /**
     * The page's own filters beyond the search, as strings ('' when unset).
     *
     * @return array<string, string>
     */
    protected function filterValues(): array
    {
        return [];
    }
}
