<?php

namespace App\Http\Requests\Web\Agent;

use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;

class UpdateAgentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->agent());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
        ];
    }

    public function agent(): Agent
    {
        /** @var Agent */
        return $this->route('agent');
    }

    public function name(): string
    {
        return (string) $this->validated('name');
    }
}
