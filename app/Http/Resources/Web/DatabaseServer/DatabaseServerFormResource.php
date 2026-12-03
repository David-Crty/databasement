<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Http\Resources\Web\WebResource;
use App\Models\DatabaseServer;
use App\Models\DatabaseServerSshConfig;
use Illuminate\Http\Request;

/**
 * A database server as the edit form starts from, named as the form fields.
 * No secret is sent: the password and the SSH credentials start blank, and
 * left blank they keep their stored value.
 *
 * @mixin DatabaseServer
 */
class DatabaseServerFormResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $sshConfig = $this->relatedOrNull('sshConfig', DatabaseServerSshConfig::class);
        $backups = $this->backups()->with('volumes')->get();

        return [
            'id' => $this->id,
            'values' => [
                'name' => $this->name,
                'description' => $this->description ?? '',
                'database_type' => $this->database_type->value,
                'host' => $this->host ?? '',
                'port' => (string) ($this->port ?? $this->database_type->defaultPort()),
                'username' => $this->username ?? '',
                'auth_source' => (string) $this->getExtraConfig('auth_source', ''),
                'srv_enabled' => (bool) $this->getExtraConfig('srv_enabled', false),
                'connection_options' => (string) $this->getExtraConfig('connection_options', ''),
                'ssl_enabled' => (bool) $this->getExtraConfig('ssl_enabled', false),
                'connection_database' => (string) $this->getExtraConfig('connection_database', ''),
                'dump_flags' => (string) $this->getExtraConfig('dump_flags', ''),
                'dump_format' => (string) $this->getExtraConfig('dump_format', 'plain'),
                'dump_privileges' => (bool) $this->getExtraConfig('dump_privileges', false),
                'agent_id' => $this->agent_id,
                'backups_enabled' => $this->backups_enabled ?? true,
                'notification_trigger' => $this->notification_trigger->value,
                'notification_channel_selection' => $this->notification_channel_selection->value,
                'notification_channel_ids' => $this->notificationChannels()->pluck('notification_channels.id')->all(),
                'ssh_enabled' => $sshConfig !== null,
                'ssh_config_mode' => $sshConfig !== null ? 'existing' : 'create',
                'ssh_config_id' => $sshConfig?->id,
                'ssh_host' => $sshConfig !== null ? $sshConfig->host : '',
                'ssh_port' => (string) ($sshConfig !== null ? $sshConfig->port : 22),
                'ssh_username' => $sshConfig !== null ? $sshConfig->username : '',
                'ssh_auth_type' => $sshConfig !== null ? $sshConfig->auth_type : 'password',
                'ssh_compression' => $sshConfig !== null && $sshConfig->compression,
                'backups' => $backups->isEmpty()
                    ? [$this->newBackup()]
                    : BackupConfigurationFormResource::list($backups),
            ],
        ];
    }

    /**
     * The card a server without backup configurations starts with.
     *
     * @return array<string, mixed>
     */
    private function newBackup(): array
    {
        $backup = BackupConfigurationFormResource::defaults(null);

        if ($this->database_type === DatabaseType::SQLITE) {
            $backup['database_names'] = [''];
        }

        return $backup;
    }
}
