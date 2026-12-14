<?php

namespace App\Http\Requests\Web\Volume;

use App\Models\Volume;
use Illuminate\Foundation\Http\FormRequest;

class DeleteVolumeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->volume());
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

    public function volume(): Volume
    {
        /** @var Volume */
        return $this->route('volume');
    }

    /**
     * Delete only the records and leave the backup files on the storage.
     */
    public function keepFiles(): bool
    {
        return $this->boolean('keep_files');
    }
}
