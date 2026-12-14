<?php

namespace App\Http\Requests\Web\Snapshot;

use App\Http\Requests\Web\Concerns\OpensLinkedJob;
use App\Http\Requests\Web\Snapshot\Concerns\FiltersSnapshots;
use Illuminate\Foundation\Http\FormRequest;

class ListSnapshotsRequest extends FormRequest
{
    use FiltersSnapshots, OpensLinkedJob;

    /**
     * Every member lists the snapshots of their organization.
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
        return [...$this->snapshotFilterRules(), ...$this->linkedJobRules()];
    }
}
