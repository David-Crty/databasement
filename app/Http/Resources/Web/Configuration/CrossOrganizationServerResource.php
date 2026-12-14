<?php

namespace App\Http\Resources\Web\Configuration;

use App\Enums\BackupJobStatus;
use App\Http\Resources\Web\WebResource;
use App\Models\DatabaseServer;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * A server of any organization with its latest backup, as
 * CrossOrganizationServerQuery::build() loads it.
 *
 * @mixin DatabaseServer
 */
class CrossOrganizationServerResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $status = $this->resource->getAttribute('latest_backup_status');
        $at = $this->resource->getAttribute('latest_backup_at');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'databaseType' => $this->database_type->value,
            'organization' => $this->organization->name,
            'latestBackupStatus' => $status instanceof BackupJobStatus ? $status->value : 'never',
            'latestBackupAgo' => $at instanceof Carbon ? $at->diffForHumans() : null,
        ];
    }
}
