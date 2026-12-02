<?php

namespace App\Http\Resources\Web\Restore;

use App\Http\Resources\Web\WebResource;
use App\Models\Snapshot;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A snapshot the restore wizard offers, and its summary once chosen.
 *
 * @mixin Snapshot
 */
class RestorableSnapshotResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'databaseName' => $this->database_name,
            'databaseType' => $this->database_type->value,
            'serverName' => $this->databaseServer->name,
            'comment' => $this->comment,
            'createdAt' => Formatters::humanDate($this->created_at),
            'createdAgo' => $this->created_at?->diffForHumans(),
            'size' => $this->getHumanFileSize(),
            // Dumped with owners and privileges: the restore sets the objects' owners itself.
            'preservesPrivileges' => (bool) ($this->metadata['dump_privileges'] ?? false),
            // Only a pg_dump custom-format archive restores in parallel.
            'customFormat' => ($this->metadata['dump_format'] ?? null) === 'custom',
        ];
    }
}
