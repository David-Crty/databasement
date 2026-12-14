<?php

namespace App\Http\Requests\Web\Snapshot;

use App\Http\Requests\Web\Snapshot\Concerns\SelectsSnapshots;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Delete a selection of snapshots. Locked and in-progress ones are skipped.
 */
class CreateSnapshotDeletionRequest extends FormRequest
{
    use SelectsSnapshots {
        rules as selectionRules;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [...$this->selectionRules(), 'keep_files' => ['boolean']];
    }

    public function keepFiles(): bool
    {
        return $this->boolean('keep_files');
    }
}
