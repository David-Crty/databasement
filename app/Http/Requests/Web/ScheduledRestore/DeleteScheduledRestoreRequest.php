<?php

namespace App\Http\Requests\Web\ScheduledRestore;

use App\Models\ScheduledRestore;
use Illuminate\Foundation\Http\FormRequest;

class DeleteScheduledRestoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->scheduledRestore());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function scheduledRestore(): ScheduledRestore
    {
        /** @var ScheduledRestore */
        return $this->route('scheduledRestore');
    }
}
