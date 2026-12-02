<?php

namespace App\Support\DatabaseConnection;

use App\Enums\DatabaseType;

/**
 * Per-database-type connection knowledge, shared by the web form and the
 * REST API: validation rules, connection-test rules, extra_config payloads,
 * dump-preview config and the field defaults the form starts from.
 *
 * Adding a database type means wiring its case in {@see self::for()} (a new
 * subclass, or {@see ClientServerConnectionRules} when host/port/credentials
 * suffice) plus a React component under
 * resources/js/components/database-server/connections/.
 */
abstract class ConnectionRules
{
    public static function for(?DatabaseType $type): self
    {
        return match ($type) {
            DatabaseType::MYSQL => new MysqlConnectionRules,
            DatabaseType::POSTGRESQL => new PostgresConnectionRules,
            DatabaseType::SQLITE => new SqliteConnectionRules,
            DatabaseType::REDIS => new RedisConnectionRules,
            DatabaseType::MONGODB => new MongodbConnectionRules,
            DatabaseType::MSSQL, DatabaseType::FIREBIRD, null => new ClientServerConnectionRules,
        };
    }

    /**
     * Validation rules for the connection fields and the type's own settings
     * when the server is saved. Shared rules (SSH tunnel, base fields) stay
     * with the request.
     *
     * @return array<string, mixed>
     */
    abstract public function rules(ConnectionInput $input): array;

    /**
     * Validation rules for the standalone "Test Connection" action.
     *
     * @param  array<string, mixed>  $sshRules  The SSH tunnel rules, for types that test through it
     * @return array<string, mixed>
     */
    abstract public function testConnectionRules(ConnectionInput $input, array $sshRules): array;

    /**
     * Type-specific extra_config payload used for in-memory connection tests.
     *
     * @return array<string, mixed>
     */
    public function extraConfig(ConnectionInput $input): array
    {
        return [];
    }

    /**
     * Type-specific additions to the dump-command preview config.
     *
     * @param  string|null  $serverVersion  The version the target reported, when {@see probesServerVersion()} asked for it
     * @return array<string, mixed>
     */
    public function dumpPreviewConfig(ConnectionInput $input, ?string $serverVersion): array
    {
        return [];
    }

    /**
     * Whether the dump preview depends on the version of the server the
     * fields point at, and the fields are complete enough to ask it.
     */
    public function probesServerVersion(ConnectionInput $input): bool
    {
        return false;
    }

    /**
     * Field values the form fills in, when blank, as the user switches to
     * this type.
     *
     * @return array<string, string>
     */
    public function defaults(): array
    {
        return [];
    }

    /**
     * Whether the server may run without credentials.
     */
    public function optionalCredentials(): bool
    {
        return false;
    }
}
