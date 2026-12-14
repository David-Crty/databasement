<?php

namespace App\Http\Requests\Web\Snapshot;

use App\Models\Snapshot;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSnapshotCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->snapshot());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'comment' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function snapshot(): Snapshot
    {
        /** @var Snapshot */
        return $this->route('snapshot');
    }

    /**
     * The trimmed comment, or null to clear it.
     */
    public function comment(): ?string
    {
        $comment = trim((string) $this->validated('comment'));

        return $comment !== '' ? $comment : null;
    }
}
