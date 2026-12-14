<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Models\Backup;
use App\Models\DatabaseServer;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * "Backup now": every backup configuration of the server, one of them
 * (`backup_id`), or only the databases picked per configuration
 * (`databases`, keyed by backup id). The action checks each database is
 * within its configuration's scope.
 */
class CreateDatabaseServerBackupRequest extends FormRequest
{
    public function authorize(): bool
    {
        // A Redis backup always covers the whole instance.
        $picksDatabases = $this->has('databases') && $this->databaseServer()->database_type === DatabaseType::REDIS;

        return $this->user()->can('backup', $this->databaseServer()) && ! $picksDatabases;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $server = $this->databaseServer();

        return [
            'backup_id' => ['nullable', 'string', 'prohibits:databases', Rule::in($server->backups->modelKeys())],
            'databases' => ['nullable', 'array'],
            'databases.*' => ['nullable', 'array'],
            'databases.*.*' => ['string', 'max:'.($server->database_type->identifiesDatabasesByPath() ? 1000 : 255)],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($this->has('databases') && $this->databaseNames() === []) {
                    $validator->errors()->add('databases', __('Select at least one database to back up.'));
                }
            },
        ];
    }

    public function databaseServer(): DatabaseServer
    {
        /** @var DatabaseServer $server */
        $server = $this->route('server');

        return $server->loadMissing(['backups.volumes', 'backups.backupSchedule']);
    }

    public function backupId(): ?string
    {
        $id = $this->input('backup_id');

        return is_string($id) && $id !== '' ? $id : null;
    }

    /**
     * The configurations to trigger.
     *
     * @return Collection<int, Backup>
     */
    public function backups(): Collection
    {
        $backups = $this->databaseServer()->backups;
        $backupId = $this->backupId();

        if ($backupId !== null) {
            return $backups->where('id', $backupId)->values();
        }

        if ($this->has('databases')) {
            $picked = $this->databaseNames();

            return $backups->filter(fn (Backup $backup): bool => isset($picked[$backup->id]))->values();
        }

        return $backups;
    }

    /**
     * Per backup id of this server, the databases picked (none left out).
     *
     * @return array<string, list<string>>
     */
    public function databaseNames(): array
    {
        $input = $this->input('databases');
        $backupIds = $this->databaseServer()->backups->modelKeys();
        $picked = [];

        foreach (is_array($input) ? $input : [] as $backupId => $names) {
            $names = array_values(array_filter(is_array($names) ? $names : [], fn (mixed $name): bool => is_string($name) && $name !== ''));

            if (in_array($backupId, $backupIds, true) && $names !== []) {
                $picked[(string) $backupId] = $names;
            }
        }

        return $picked;
    }
}
