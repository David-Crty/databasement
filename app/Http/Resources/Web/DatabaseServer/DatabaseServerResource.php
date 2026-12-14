<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Http\Resources\Web\WebResource;
use App\Models\DatabaseServer;
use Illuminate\Http\Request;

/**
 * A server as its page shows it: identity, connection (never the password),
 * dump options, agent and backup configurations. Needs `sshConfig`, `agent`,
 * `backups.volumes` and `backups.backupSchedule` loaded.
 *
 * @mixin DatabaseServer
 */
class DatabaseServerResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $type = $this->database_type;
        $isPostgres = $type === DatabaseType::POSTGRESQL;
        $authSource = $this->getExtraConfig('auth_source');
        $dumpFlags = $this->getExtraConfig('dump_flags');
        $ssh = $this->sshConfig;
        $this->backups->each->setRelation('databaseServer', $this->resource);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description ?: null,
            'type' => $type->value,
            'typeLabel' => $type->label(),
            'host' => $this->host,
            'port' => $this->port,
            'username' => $this->username ?: null,
            'hasPassword' => filled($this->resource->getRawOriginal('password')),
            'databaseFiles' => $type === DatabaseType::SQLITE ? $this->resolveDatabaseNames() : [],
            'ssl' => in_array($type, [DatabaseType::MYSQL, DatabaseType::POSTGRESQL, DatabaseType::REDIS], true)
                ? (bool) $this->getExtraConfig('ssl_enabled', false)
                : null,
            'authSource' => is_string($authSource) && $authSource !== '' ? $authSource : null,
            'dumpFormat' => $isPostgres ? (string) $this->getExtraConfig('dump_format', 'plain') : null,
            'dumpFlags' => is_string($dumpFlags) && $dumpFlags !== '' ? $dumpFlags : null,
            'ssh' => $ssh ? $ssh->username.'@'.$ssh->host.':'.$ssh->port : null,
            'agent' => $this->agent ? [
                'name' => $this->agent->name,
                'online' => $this->agent->isOnline(),
                'status' => $this->agent->connectionStatus(),
                'lastHeartbeatAgo' => $this->agent->last_heartbeat_at?->diffForHumans(),
            ] : null,
            'backupsEnabled' => (bool) $this->backups_enabled,
            'backups' => BackupConfigurationResource::list($this->backups),
        ];
    }
}
