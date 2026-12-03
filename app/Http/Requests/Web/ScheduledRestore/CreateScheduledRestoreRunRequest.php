<?php

namespace App\Http\Requests\Web\ScheduledRestore;

use App\Models\ScheduledRestore;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Run a scheduled restore now. A disabled one runs too (the page asks first)
 * and stays disabled.
 */
class CreateScheduledRestoreRunRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('run', $this->scheduledRestore());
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
