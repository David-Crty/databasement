<?php

namespace App\Http\Requests\Web\Settings;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePreferencesRequest extends FormRequest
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
        /** @var array<string, string> $available */
        $available = config('app.available_locales', []);

        return [
            'locale' => ['required', 'string', Rule::in(array_keys($available))],
        ];
    }

    public function locale(): string
    {
        return (string) $this->validated('locale');
    }
}
