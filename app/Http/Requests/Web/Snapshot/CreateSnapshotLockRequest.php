<?php

namespace App\Http\Requests\Web\Snapshot;

use App\Models\Snapshot;
use Illuminate\Foundation\Http\FormRequest;

class CreateSnapshotLockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('lock', $this->snapshot());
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
