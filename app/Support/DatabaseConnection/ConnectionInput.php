<?php

namespace App\Support\DatabaseConnection;

use App\Enums\DatabaseType;

/**
 * The connection fields of a database server as a form or an API call sends
 * them, before they are saved: what {@see ConnectionRules} reads.
 */
final readonly class ConnectionInput
{
    public function __construct(
        public ?DatabaseType $type,
        public string $host = '',
        public ?int $port = null,
        public string $username = '',
        public string $password = '',
        public string $authSource = '',
        public bool $srvEnabled = false,
        public string $connectionOptions = '',
        public bool $sslEnabled = false,
        public string $connectionDatabase = '',
        public string $dumpFormat = 'plain',
        public bool $dumpPrivileges = false,
        public string $dumpFlags = '',
        public bool $sshEnabled = false,
        public bool $hasAgent = false,
        /** A saved server is being edited: a blank password keeps the stored one. */
        public bool $editing = false,
    ) {}

    /**
     * @param  array<string, mixed>  $input  The request fields, named as the server columns and extra-config keys
     */
    public static function fromArray(array $input, bool $editing = false): self
    {
        $string = fn (string $key, string $default = ''): string => is_scalar($input[$key] ?? null) ? (string) $input[$key] : $default;
        $bool = fn (string $key): bool => filter_var($input[$key] ?? false, FILTER_VALIDATE_BOOLEAN);

        return new self(
            type: DatabaseType::tryFrom($string('database_type')),
            host: $string('host'),
            port: is_numeric($input['port'] ?? null) ? (int) $input['port'] : null,
            username: $string('username'),
            password: $string('password'),
            authSource: $string('auth_source'),
            srvEnabled: $bool('srv_enabled'),
            connectionOptions: $string('connection_options'),
            sslEnabled: $bool('ssl_enabled'),
            connectionDatabase: $string('connection_database'),
            dumpFormat: $string('dump_format', 'plain'),
            dumpPrivileges: $bool('dump_privileges'),
            dumpFlags: $string('dump_flags'),
            sshEnabled: $bool('ssh_enabled'),
            hasAgent: $string('agent_id') !== '',
            editing: $editing,
        );
    }
}
