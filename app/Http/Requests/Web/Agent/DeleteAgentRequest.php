<?php

namespace App\Http\Requests\Web\Agent;

use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;

class DeleteAgentRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Agent $agent */
        $agent = $this->route('agent');

        return $this->user()->can('delete', $agent);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
