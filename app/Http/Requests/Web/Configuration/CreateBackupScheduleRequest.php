<?php

namespace App\Http\Requests\Web\Configuration;

use App\Http\Requests\Web\Configuration\Concerns\ValidatesCronExpressions;
use App\Models\BackupSchedule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateBackupScheduleRequest extends FormRequest
{
    use ValidatesCronExpressions;

    public function authorize(): bool
    {
        return $this->user()->can('create', BackupSchedule::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('backup_schedules', 'name')],
            'expression' => ['required', 'string', 'max:100', $this->cronRule()],
        ];
    }

    public function name(): string
    {
        return (string) $this->validated('name');
    }

    public function expression(): string
    {
        return (string) $this->validated('expression');
    }
}
