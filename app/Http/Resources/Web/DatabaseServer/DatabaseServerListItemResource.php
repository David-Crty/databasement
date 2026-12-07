<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Enums\NotificationChannelSelection;
use App\Http\Resources\Web\WebResource;
use App\Models\DatabaseServer;
use App\Models\NotificationChannel;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * A row of the database servers list (DatabaseServerQuery::buildFromParams).
 *
 * @mixin DatabaseServer
 */
class DatabaseServerListItemResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $hasBackups = $this->backups->isNotEmpty();
        $canBackup = $this->backups_enabled && $user->can('backup', $this->resource);
        $this->backups->each->setRelation('databaseServer', $this->resource);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description ? Str::limit($this->description, 50) : null,
            'type' => $this->database_type->value,
            'typeLabel' => $this->database_type->label(),
            'connectionLabel' => $this->getConnectionLabel(),
            'connectionDetails' => $this->getConnectionDetails(),
            'ssh' => $this->getSshDisplayName(),
            'agent' => $this->agent ? [
                'name' => $this->agent->name,
                'online' => $this->agent->isOnline(),
                'status' => $this->agent->connectionStatus(),
            ] : null,
            'notifications' => [
                'trigger' => $this->notification_trigger->value,
                'label' => $this->notification_trigger->label(),
                'selection' => $this->notification_channel_selection->value,
                'channels' => $this->notification_channel_selection === NotificationChannelSelection::Selected
                    ? $this->notificationChannels->take(5)->map(fn (NotificationChannel $channel) => [
                        'name' => $channel->name,
                        'typeLabel' => $channel->type->label(),
                    ])->values()
                    : [],
                'selectedCount' => $this->notificationChannels->count(),
            ],
            'backupsEnabled' => (bool) $this->backups_enabled,
            'backups' => BackupConfigurationResource::list($this->backups),
            'snapshotsCount' => (int) $this->resource->getAttribute('snapshots_count'),
            'restoresCount' => (int) $this->resource->getAttribute('restores_count'),
            // Every snapshot of the server goes with it, whatever its status.
            'deleteSnapshotCount' => (int) $this->resource->getAttribute('all_snapshots_count'),
            'can' => [
                'backup' => $canBackup && $hasBackups,
                'backupConfiguration' => $canBackup,
                'backupDatabases' => $canBackup && $hasBackups && $this->database_type !== DatabaseType::REDIS,
                'restore' => $user->can('restore', $this->resource),
                'adminer' => $this->supportsAdminer() && $user->can('adminer', DatabaseServer::class),
                'update' => $user->can('viewForm', $this->resource),
                'toggleBackups' => $hasBackups && $user->can('update', $this->resource),
                'delete' => $user->can('delete', $this->resource),
            ],
        ];
    }
}
