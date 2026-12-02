<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Models\DatabaseServer;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The databases a one-off backup of a server can pick from. A Redis backup
 * always covers the whole instance, so it has none.
 */
class ListDatabaseServerBackupDatabasesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('backup', $this->databaseServer())
            && $this->databaseServer()->database_type !== DatabaseType::REDIS;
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
        /** @var DatabaseServer $server */
        $server = $this->route('server');

        return $server->loadMissing(['backups.volumes', 'backups.backupSchedule']);
    }
}
