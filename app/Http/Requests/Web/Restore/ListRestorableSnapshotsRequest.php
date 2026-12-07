<?php

namespace App\Http\Requests\Web\Restore;

use App\Enums\DatabaseType;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Queries\SnapshotQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * The snapshot picker of the restore wizard: completed snapshots still on a
 * volume, of the target's type when the wizard restores onto a given server.
 * Redis snapshots are restored by hand, so they are never offered.
 */
class ListRestorableSnapshotsRequest extends FormRequest
{
    public function authorize(): bool
    {
        $target = $this->targetServer();

        return $this->user()->can('create', Restore::class)
            && ($target === null || $this->user()->can('restore', $target));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'target_server_id' => ['nullable', 'string', 'max:26'],
            'database_type' => ['nullable', Rule::enum(DatabaseType::class)],
            'server_id' => ['nullable', 'string', 'max:26'],
            'search' => ['nullable', 'string', 'max:255'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * The server the wizard restores onto, resolved inside the organization.
     */
    public function targetServer(): ?DatabaseServer
    {
        return once(function (): ?DatabaseServer {
            $id = $this->query('target_server_id');

            return is_string($id) && $id !== '' ? DatabaseServer::query()->findOrFail($id) : null;
        });
    }

    /**
     * The target's type when there is one, else the picker's type filter.
     */
    public function databaseType(): ?string
    {
        return $this->targetServer()?->database_type->value
            ?? ($this->validated('database_type') ?: null);
    }

    /**
     * @return Builder<Snapshot>
     */
    public function snapshotsQuery(): Builder
    {
        $type = $this->databaseType();
        $serverId = $this->validated('server_id');

        return SnapshotQuery::buildFromParams(
            search: $this->validated('search'),
            statusFilter: 'completed',
            sortColumn: 'created_at',
            sortDirection: 'desc',
        )
            ->when($type, fn (Builder $query) => $query->whereRaw('database_type = ?', [$type]))
            ->when($serverId, fn (Builder $query) => $query->where('database_server_id', $serverId))
            ->where('database_type', '!=', DatabaseType::REDIS->value)
            ->completed()
            ->fileExists();
    }
}
