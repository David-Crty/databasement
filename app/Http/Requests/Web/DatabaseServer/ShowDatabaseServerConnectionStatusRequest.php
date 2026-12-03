<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

class ShowDatabaseServerConnectionStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('view', $this->databaseServer());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function databaseServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->route('server');
    }
}
