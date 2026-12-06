<?php

namespace App\Http\Requests\Web\Restore;

use App\Models\DatabaseServer;
use App\Models\Snapshot;
use Illuminate\Foundation\Http\FormRequest;

/**
 * A server chosen as the destination of a restore: its databases and, for a
 * given snapshot, the copies it can read and the name to restore into.
 */
class ShowRestoreTargetRequest extends FormRequest
{
    public function authorize(): bool
    {
        $snapshot = $this->snapshot();

        return $this->user()->can('restore', $this->targetServer())
            && ($snapshot === null || $this->user()->can('restoreFrom', $snapshot));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'snapshot_id' => ['nullable', 'string', 'max:26'],
        ];
    }

    public function targetServer(): DatabaseServer
    {
        /** @var DatabaseServer */
        return $this->route('databaseServer');
    }

    public function snapshot(): ?Snapshot
    {
        return once(function (): ?Snapshot {
            $id = $this->query('snapshot_id');

            return is_string($id) && $id !== '' ? Snapshot::query()->findOrFail($id) : null;
        });
    }
}
