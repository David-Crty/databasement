<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Opening Adminer on a server: the global switch and the use-adminer ability
 * (DatabaseServerPolicy@adminer), and a server Adminer can reach.
 */
class CreateDatabaseServerAdminerSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('adminer', DatabaseServer::class)
            && $this->user()->can('view', $this->databaseServer())
            && $this->databaseServer()->supportsAdminer();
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
