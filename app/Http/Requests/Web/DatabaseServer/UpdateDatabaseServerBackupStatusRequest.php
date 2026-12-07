<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Turning a server's backups on or off.
 */
class UpdateDatabaseServerBackupStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->databaseServer());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'enabled' => ['required', 'boolean'],
        ];
    }

    public function databaseServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->route('server');
    }

    public function enabled(): bool
    {
        return $this->boolean('enabled');
    }
}
