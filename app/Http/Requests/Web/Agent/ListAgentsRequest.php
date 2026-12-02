<?php

namespace App\Http\Requests\Web\Agent;

use App\Http\Requests\Web\Concerns\ListsRecords;
use Illuminate\Foundation\Http\FormRequest;

class ListAgentsRequest extends FormRequest
{
    use ListsRecords;

    /**
     * Every member may list the agents of their organization.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->listRules();
    }

    protected function sortableColumns(): array
    {
        return ['name', 'last_heartbeat_at', 'created_at'];
    }
}
