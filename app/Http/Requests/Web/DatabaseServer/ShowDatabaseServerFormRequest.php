<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\ReturnsToPreviousPage;
use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The create and edit pages. The demo user may open them but not save.
 */
class ShowDatabaseServerFormRequest extends FormRequest
{
    use ReturnsToPreviousPage;

    public function authorize(): bool
    {
        return $this->user()->can('viewForm', $this->databaseServer() ?? DatabaseServer::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function databaseServer(): ?DatabaseServer
    {
        $server = $this->route('server');

        return $server instanceof DatabaseServer ? $server : null;
    }

    /**
     * The page the edit form returns to once saved.
     */
    public function returnUrl(DatabaseServer $server): string
    {
        return $this->safeReturnUrl(url()->previous(route('database-servers.index')), $server);
    }
}
