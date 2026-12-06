<?php

namespace App\Http\Requests\Web\Configuration;

use Illuminate\Foundation\Http\FormRequest;

/**
 * A cron expression in words, previewed while it is typed.
 */
class ShowCronDescriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'expression' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function expression(): string
    {
        return (string) $this->validated('expression', '');
    }
}
