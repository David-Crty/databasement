<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

class DeleteDatabaseServerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('delete', $this->databaseServer());
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'keep_files' => ['boolean'],
        ];
    }

    public function databaseServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->route('server');
    }

    /**
     * Delete only the records and leave the backup files on the storage.
     */
    public function keepFiles(): bool
    {
        return $this->boolean('keep_files');
    }

    /**
     * Back where the deletion started, unless that was the server's own page.
     */
    public function returnUrl(): string
    {
        $previous = url()->previous();

        return str_starts_with($previous, route('database-servers.show', $this->databaseServer()))
            ? route('database-servers.index')
            : $previous;
    }
}
