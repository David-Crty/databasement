<?php

namespace App\Support\DatabaseConnection;

use App\Enums\DatabaseType;
use App\Models\DatabaseServer;
use App\Services\Backup\Databases\DatabaseProvider;
use App\Services\Backup\ShellProcessor;
use Closure;
use Illuminate\Support\Facades\Cache;

/**
 * The dump command a server's backups would run, with placeholder
 * credentials, as the server form previews it.
 */
class DumpCommandPreview
{
    /** Bounds the whole probe, SSH tunnel included. */
    private const int PROBE_TIMEOUT_SECONDS = 3;

    /** How long a probed version is reused while the connection fields stay the same. */
    private const int PROBE_CACHE_SECONDS = 600;

    /** How long a server that could not be reached is not asked again. */
    private const int FAILED_PROBE_CACHE_SECONDS = 30;

    public function __construct(private readonly DatabaseProvider $provider) {}

    /**
     * @param  Closure(int): DatabaseServer  $testServer  The unsaved server the fields describe, given a connect timeout
     * @param  string  $connectionKey  Identifies everything the probe connects with (SSH tunnel and stored secrets included)
     */
    public function for(ConnectionInput $input, Closure $testServer, string $connectionKey): string
    {
        $type = $input->type;

        if ($type === null || $type === DatabaseType::SQLITE) {
            return '';
        }

        $rules = ConnectionRules::for($type);
        $serverVersion = $rules->probesServerVersion($input) ? $this->serverVersion($testServer, $connectionKey) : null;

        $config = array_merge([
            'host' => 'hostname',
            'port' => $type->defaultPort(),
            'database' => 'dbname',
            'dump_flags' => $input->dumpFlags,
            'user' => 'user',
            'pass' => '********',
        ], $rules->dumpPreviewConfig($input, $serverVersion));

        try {
            $database = $this->provider->makeConfigured($type, $config);

            // Redact credentials so the preview matches what gets logged. For
            // MongoDB the password lives in the URI userinfo, where the raw
            // placeholder would otherwise render URL-encoded (e.g. %2A%2A…).
            return (new ShellProcessor)->sanitize($database->dump('/path/to/output')->command);
        } catch (\Throwable) {
            return '';
        }
    }

    /**
     * The version the server reports, or null when it cannot be reached.
     * Cached per connection, so typing in the dump flags does not reconnect.
     *
     * @param  Closure(int): DatabaseServer  $testServer
     */
    private function serverVersion(Closure $testServer, string $connectionKey): ?string
    {
        $cacheKey = 'dump-preview-version:'.hash('sha256', $connectionKey);
        $version = Cache::get($cacheKey);

        if (! is_string($version)) {
            try {
                $version = $this->provider->serverVersionForServer($testServer(self::PROBE_TIMEOUT_SECONDS)) ?? '';
            } catch (\Throwable) {
                $version = '';
            }

            Cache::put($cacheKey, $version, $version !== '' ? self::PROBE_CACHE_SECONDS : self::FAILED_PROBE_CACHE_SECONDS);
        }

        return $version !== '' ? $version : null;
    }
}
