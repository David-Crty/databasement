<?php

namespace App\Http\Requests\Web\Agent;

use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The create and edit pages.
 */
class ShowAgentFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        $agent = $this->route('agent');

        return $agent instanceof Agent
            ? $this->user()->can('update', $agent)
            : $this->user()->can('create', Agent::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
