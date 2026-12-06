<?php

namespace App\Http\Requests\Web\Restore;

use App\Models\Restore;
use Illuminate\Foundation\Http\FormRequest;

class DeleteRestoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->restore());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function restore(): Restore
    {
        /** @var Restore */
        return $this->route('restore');
    }
}
