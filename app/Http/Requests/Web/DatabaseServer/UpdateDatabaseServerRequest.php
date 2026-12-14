<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\ReturnsToPreviousPage;
use App\Http\Requests\Web\DatabaseServer\Concerns\SavesDatabaseServer;
use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * A blank password or SSH secret keeps the stored one.
 */
class UpdateDatabaseServerRequest extends FormRequest
{
    use ReturnsToPreviousPage, SavesDatabaseServer {
        SavesDatabaseServer::rules as savedServerRules;
    }

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->databaseServer()) && $this->mayUpdateSshConfig();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->savedServerRules(),
            'return_url' => ['nullable', 'string'],
        ];
    }

    public function databaseServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->route('server');
    }

    /**
     * The page the user came from before the form, when it is safe to go
     * back to.
     */
    public function returnUrl(): string
    {
        return $this->safeReturnUrl($this->string('return_url')->toString() ?: null, $this->databaseServer());
    }
}
