<?php

namespace App\Http\Requests\Web\Snapshot\Concerns;

use App\Models\Snapshot;
use Illuminate\Database\Eloquent\Builder;

/**
 * A selection of the snapshot list: the ticked rows (`ids`), or every
 * snapshot matching the list's filters (`all_matching`). Ids are resolved
 * inside the current organization, so a foreign id selects nothing.
 */
trait SelectsSnapshots
{
    use FiltersSnapshots;

    public function authorize(): bool
    {
        return $this->user()->can('deleteAny', Snapshot::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->snapshotFilterRules(),
            'all_matching' => ['boolean'],
            'ids' => ['required_unless:all_matching,true', 'array', 'max:1000'],
            'ids.*' => ['string', 'max:26'],
        ];
    }

    /**
     * @return Builder<Snapshot>
     */
    public function selectedQuery(): Builder
    {
        return $this->boolean('all_matching')
            ? $this->filteredQuery()->reorder()
            : Snapshot::query()->whereKey($this->validated('ids', []));
    }
}
