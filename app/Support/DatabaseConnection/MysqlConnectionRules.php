<?php

namespace App\Support\DatabaseConnection;

class MysqlConnectionRules extends ClientServerConnectionRules
{
    public function rules(ConnectionInput $input): array
    {
        return array_merge(parent::rules($input), [
            'ssl_enabled' => 'boolean',
        ]);
    }

    public function extraConfig(ConnectionInput $input): array
    {
        return $input->sslEnabled ? ['ssl_enabled' => true] : [];
    }

    public function dumpPreviewConfig(ConnectionInput $input, ?string $serverVersion): array
    {
        return [
            'ssl_enabled' => $input->sslEnabled,
            'server_version' => $serverVersion,
        ];
    }

    /**
     * The preview names the client the backup would really run, which
     * depends on the server version. Agent-backed servers are not reachable
     * from here at all.
     */
    public function probesServerVersion(ConnectionInput $input): bool
    {
        return ! $input->hasAgent && $input->host !== '' && $input->username !== '';
    }
}
