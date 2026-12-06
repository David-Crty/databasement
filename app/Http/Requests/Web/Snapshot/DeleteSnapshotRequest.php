<?php

namespace App\Http\Requests\Web\Snapshot;

use App\Models\Snapshot;
use Illuminate\Foundation\Http\FormRequest;

class DeleteSnapshotRequest extends FormRequest
{
    /**
     * Refused for a locked snapshot, whatever the user's abilities.
     */
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->snapshot());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'keep_files' => ['boolean'],
        ];
    }

    public function snapshot(): Snapshot
    {
        /** @var Snapshot */
        return $this->route('snapshot');
    }

    public function keepFiles(): bool
    {
        return $this->boolean('keep_files');
    }
}
