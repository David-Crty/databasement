<?php

namespace App\Http\Requests\Web\Restore;

use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Rules\SafeDatabaseName;
use App\Services\Backup\DTO\RestoreOptions;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Restore a snapshot onto a target server, as the restore wizard submits it.
 * Both are resolved inside the current organization: a foreign id is a 404.
 */
class CreateRestoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $snapshot = $this->snapshot();
        $target = $this->targetServer();

        return $user->can('create', Restore::class)
            && ($snapshot === null || $user->can('restoreFrom', $snapshot))
            && ($target === null || $user->can('restore', $target));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'snapshot_id' => ['required', 'string'],
            'target_server_id' => ['required', 'string'],
            'schema_name' => $this->targetServer()?->database_type->databaseNameRules()
                ?? ['required', 'string', 'max:255', new SafeDatabaseName],
            'snapshot_file_id' => ['nullable', 'string', 'max:26'],
            'options' => ['array'],
            'options.force_database' => ['boolean'],
            'options.owner_user' => ['nullable', 'string', 'max:255'],
            'options.parallel_restore' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->targetServer()?->database_type->databaseNameMessages('schema_name') ?? [];
    }

    public function snapshot(): ?Snapshot
    {
        return once(function (): ?Snapshot {
            $id = $this->input('snapshot_id');

            return is_string($id) && $id !== '' ? Snapshot::query()->findOrFail($id) : null;
        });
    }

    public function targetServer(): ?DatabaseServer
    {
        return once(function (): ?DatabaseServer {
            $id = $this->input('target_server_id');

            return is_string($id) && $id !== '' ? DatabaseServer::query()->findOrFail($id) : null;
        });
    }

    public function validSnapshot(): Snapshot
    {
        /** @var Snapshot */
        return $this->snapshot();
    }

    public function validTargetServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->targetServer();
    }

    public function schemaName(): string
    {
        return (string) $this->validated('schema_name');
    }

    /**
     * The stored copy to read from; null lets the restore pick one.
     */
    public function snapshotFileId(): ?string
    {
        $id = $this->validated('snapshot_file_id');

        return is_string($id) && $id !== '' ? $id : null;
    }

    public function options(): RestoreOptions
    {
        /** @var array<string, mixed> $options */
        $options = $this->validated('options', []);

        return RestoreOptions::fromArray($options);
    }
}
