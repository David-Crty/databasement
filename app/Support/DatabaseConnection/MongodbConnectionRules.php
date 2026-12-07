<?php

namespace App\Support\DatabaseConnection;

use App\Rules\SafeHost;

class MongodbConnectionRules extends ClientServerConnectionRules
{
    public function rules(ConnectionInput $input): array
    {
        return array_merge(parent::rules($input), [
            'port' => $this->portRule($input),
            'username' => 'nullable|string|max:255',
            'auth_source' => 'nullable|string|max:255',
            'srv_enabled' => 'boolean',
            'connection_options' => 'nullable|string|max:500',
        ]);
    }

    public function testConnectionRules(ConnectionInput $input): array
    {
        return [
            'host' => ['required', 'string', 'max:255', new SafeHost],
            'port' => $this->portRule($input),
        ];
    }

    /**
     * SRV connections resolve host/port from DNS, so no port is given.
     */
    private function portRule(ConnectionInput $input): string
    {
        return $input->srvEnabled
            ? 'nullable|integer|min:1|max:65535'
            : 'required|integer|min:1|max:65535';
    }

    public function extraConfig(ConnectionInput $input): array
    {
        return [
            'auth_source' => $input->authSource,
            'srv_enabled' => $input->srvEnabled,
            'connection_options' => $input->connectionOptions,
        ];
    }

    public function dumpPreviewConfig(ConnectionInput $input, ?string $serverVersion): array
    {
        return [
            'auth_source' => $input->authSource !== '' ? $input->authSource : 'admin',
            'srv' => $input->srvEnabled,
            'connection_options' => $input->connectionOptions,
        ];
    }

    public function defaults(): array
    {
        return ['auth_source' => 'admin'];
    }

    public function optionalCredentials(): bool
    {
        return true;
    }
}
