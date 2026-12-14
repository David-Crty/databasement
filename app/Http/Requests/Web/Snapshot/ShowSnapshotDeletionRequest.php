<?php

namespace App\Http\Requests\Web\Snapshot;

use App\Http\Requests\Web\Snapshot\Concerns\SelectsSnapshots;
use Illuminate\Foundation\Http\FormRequest;

/**
 * What deleting a selection would do, asked before confirming it.
 */
class ShowSnapshotDeletionRequest extends FormRequest
{
    use SelectsSnapshots;

    /**
     * @return array{selected: int, deletable: int, skipped: int}
     */
    public function counts(): array
    {
        $selected = $this->selectedQuery()->count();
        $deletable = $this->selectedQuery()->deletable()->count();

        return ['selected' => $selected, 'deletable' => $deletable, 'skipped' => $selected - $deletable];
    }
}
