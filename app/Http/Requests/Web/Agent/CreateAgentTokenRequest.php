<?php

namespace App\Http\Requests\Web\Agent;

use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Regenerate an agent's token, revoking the current one.
 */
class CreateAgentTokenRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Agent $agent */
        $agent = $this->route('agent');

        return $this->user()->can('update', $agent);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
