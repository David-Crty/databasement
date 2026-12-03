<?php

namespace App\Http\Requests\Web\Restore;

use App\Models\Snapshot;
use Illuminate\Foundation\Http\FormRequest;

/**
 * A snapshot chosen in the restore wizard, with the servers it can go to.
 */
class ShowRestorableSnapshotRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('restoreFrom', $this->snapshot());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function snapshot(): Snapshot
    {
        /** @var Snapshot */
        return $this->route('snapshot');
    }
}
