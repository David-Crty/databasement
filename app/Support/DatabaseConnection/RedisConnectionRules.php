<?php

namespace App\Support\DatabaseConnection;

use App\Rules\SafeHost;

/**
 * Redis servers may run without AUTH, so credentials are optional and the
 * connection test only needs a reachable host/port.
 */
class RedisConnectionRules extends ClientServerConnectionRules
{
    public function rules(ConnectionInput $input): array
    {
        return array_merge(parent::rules($input), [
            'username' => 'nullable|string|max:255',
            'ssl_enabled' => 'boolean',
        ]);
    }

    public function extraConfig(ConnectionInput $input): array
    {
        return $input->sslEnabled ? ['ssl_enabled' => true] : [];
    }

    public function dumpPreviewConfig(ConnectionInput $input, ?string $serverVersion): array
    {
        return ['ssl_enabled' => $input->sslEnabled];
    }

    public function testConnectionRules(ConnectionInput $input, array $sshRules): array
    {
        return [
            'host' => ['required', 'string', 'max:255', new SafeHost],
            'port' => 'required|integer|min:1|max:65535',
        ];
    }

    public function optionalCredentials(): bool
    {
        return true;
    }
}
