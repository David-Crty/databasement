<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\SavesDatabaseServer;
use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

class CreateDatabaseServerRequest extends FormRequest
{
    use SavesDatabaseServer;

    public function authorize(): bool
    {
        return $this->user()->can('create', DatabaseServer::class) && $this->mayUpdateSshConfig();
    }

    public function databaseServer(): ?DatabaseServer
    {
        return null;
    }
}
