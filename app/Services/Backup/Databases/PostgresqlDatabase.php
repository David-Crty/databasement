<?php

namespace App\Services\Backup\Databases;

use App\Contracts\BackupLogger;
use App\Enums\DatabaseType;
use App\Exceptions\Backup\ConnectionException;
use App\Services\Backup\Databases\Concerns\TestsConnection;
use App\Services\Backup\DTO\DatabaseOperationLog;
use App\Services\Backup\DTO\DatabaseOperationResult;
use Illuminate\Contracts\Process\ProcessResult;
use Illuminate\Process\Exceptions\ProcessTimedOutException;
use Illuminate\Support\Facades\Process;

class PostgresqlDatabase implements DatabaseInterface
{
    use TestsConnection;

    /**
     * Database opened when the server names none of its own. Conventional on a
     * self-hosted cluster; managed providers often withhold CONNECT on it.
     */
    public const string DEFAULT_CONNECTION_DATABASE = 'postgres';

    /**
     * Newest client major whose output an older server still accepts.
     *
     * pg_dump 17 and 18 write `SET transaction_timeout = 0` into every dump,
     * a GUC that only exists from PostgreSQL 17 on, and they do it whatever
     * the version of the server they read. A dump is only guaranteed to load
     * into a server at least as new as the client that wrote it, so servers
     * below 17 are dumped and restored with a client of this major instead.
     */
    private const int LEGACY_CLIENT_MAJOR = 16;

    /** @var array<string, mixed> */
    private array $config;

    private const array DUMP_OPTIONS = [
        '--clean',                  // Add DROP statements before CREATE
        '--if-exists',              // Use IF EXISTS with DROP to avoid errors
        '--no-owner',               // Don't output ownership commands (more portable)
        '--no-privileges',          // Don't output GRANT/REVOKE (more portable)
        '--quote-all-identifiers',  // Quote all identifiers (safer for reserved words)
    ];

    /**
     * Restore-side flags applied by pg_restore when reading a custom-format archive.
     * Only used by the custom-format branch of restore() — plain format uses psql -f
     * which accepts none of these. --clean/--if-exists must be passed at restore time
     * (not dump time) for custom archives. --jobs only on request (parallel_restore):
     * extension tables such as pgAgent's have their foreign keys before their data
     * loads, so a parallel restore of them fails where a serial one follows dump order.
     */
    private const array RESTORE_CUSTOM_FORMAT_OPTIONS = [
        '--clean',
        '--if-exists',
        '--no-owner',
        '--no-privileges',
    ];

    /**
     * Dropped from dump/restore options when the server is configured to
     * preserve ownership and privilege information (dump_privileges).
     */
    private const array PORTABILITY_OPTIONS = [
        '--no-owner',
        '--no-privileges',
    ];

    private const array EXCLUDED_DATABASES = [
        'rdsadmin',          // AWS RDS internal database
        'azure_maintenance', // Azure Database for PostgreSQL internal database
        'azure_sys',         // Azure Database for PostgreSQL internal database
    ];

    /**
     * @param  array<string, mixed>  $config
     */
    public function setConfig(array $config): void
    {
        $this->config = $config;
    }

    /**
     * Environment prefix that forces TLS when the server is configured to use SSL.
     *
     * Emits `PGSSLMODE=require ` (encrypted, server certificate not verified),
     * consumed by every libpq-based tool below (pg_dump, pg_restore, psql). An
     * empty string leaves libpq at its default (`prefer`), which negotiates TLS
     * opportunistically but silently falls back to plaintext.
     */
    private function sslEnvPrefix(): string
    {
        return ! empty($this->config['ssl_enabled']) ? 'PGSSLMODE=require ' : '';
    }

    public function dump(string $outputPath): DatabaseOperationResult
    {
        $options = $this->withPrivilegeOptions(self::DUMP_OPTIONS);
        // Custom format writes to a file (not stdout) so BackupTask can run
        // `pg_restore --list` on it before compressing and uploading.
        $custom = ($this->config['dump_format'] ?? 'plain') === 'custom';
        if ($custom) {
            $options[] = '--format=custom';
            $options[] = '--file='.escapeshellarg($outputPath);
        }

        $extraFlags = '';
        if (! empty($this->config['dump_flags'])) {
            $extraFlags = ' '.DatabaseOperationResult::escapeFlags($this->config['dump_flags'], DatabaseType::POSTGRESQL);
        }

        // An unqualified pattern matches the table in every schema, and the quotes stop pg_dump
        // lowercasing it. The -and-children form (pg_dump 16+) also drops a partitioned table's partitions.
        foreach ($this->config['excluded_tables'] ?? [] as $table) {
            $extraFlags .= ' '.escapeshellarg("--exclude-table-and-children=\"{$table}\"");
        }

        $major = $this->serverMajorVersion();
        $binary = $this->binary('pg_dump', $major);

        $command = sprintf(
            '%sPGPASSWORD=%s %s %s --host=%s --port=%s --username=%s%s --dbname=%s',
            $this->sslEnvPrefix(),
            escapeshellarg($this->config['pass']),
            $binary,
            implode(' ', $options),
            escapeshellarg($this->config['host']),
            escapeshellarg((string) $this->config['port']),
            escapeshellarg($this->config['user']),
            $extraFlags,
            DatabaseOperationResult::escapeDatabaseName($this->config['database']),
        );

        return new DatabaseOperationResult(command: $command, log: $this->legacyClientLog($binary, $major), writesToStdout: ! $custom);
    }

    /**
     * Build a `pg_restore --list` command for a local custom-format dump file.
     * No database connection is needed; the TOC is read from the archive alone.
     */
    public function listDumpContents(string $dumpPath): DatabaseOperationResult
    {
        $major = $this->serverMajorVersion();
        $binary = $this->binary('pg_restore', $major);

        return new DatabaseOperationResult(
            command: sprintf('%s --list %s', $binary, escapeshellarg($dumpPath)),
            log: $this->legacyClientLog($binary, $major),
        );
    }

    /**
     * Table comments from the live catalog, keyed as `schema.table`.
     *
     * `pg_restore --list` records that a COMMENT object exists but not its
     * text, so the inventory reads comments here after parsing the TOC.
     *
     * @return array<string, string|null>
     */
    public function tableCommentMap(): array
    {
        try {
            $pdo = $this->createPdoForDatabase((string) $this->config['database']);
            $statement = $pdo->query(<<<'SQL'
SELECT n.nspname AS schema_name,
       c.relname AS table_name,
       obj_description(c.oid, 'pg_class') AS comment
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind IN ('r', 'p')
  AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
SQL);
        } catch (\PDOException) {
            return [];
        }

        if ($statement === false) {
            return [];
        }

        $comments = [];
        foreach ($statement->fetchAll(\PDO::FETCH_ASSOC) as $row) {
            $schema = $row['schema_name'] ?? null;
            $table = $row['table_name'] ?? null;
            if (! is_string($schema) || ! is_string($table)) {
                continue;
            }

            $comment = $row['comment'] ?? null;
            $comments[$schema.'.'.$table] = is_string($comment) && $comment !== '' ? $comment : null;
        }

        return $comments;
    }

    public function restore(string $inputPath): DatabaseOperationResult
    {
        $major = $this->serverMajorVersion();
        $role = $this->config['restore_role'] ?? null;

        if (($this->config['dump_format'] ?? 'plain') === 'custom') {
            $binary = $this->binary('pg_restore', $major);

            return new DatabaseOperationResult(command: sprintf(
                '%sPGPASSWORD=%s %s %s --host=%s --port=%s --username=%s%s --dbname=%s %s',
                $this->sslEnvPrefix(),
                escapeshellarg($this->config['pass']),
                $binary,
                implode(' ', [
                    ...$this->withPrivilegeOptions(self::RESTORE_CUSTOM_FORMAT_OPTIONS),
                    ...(empty($this->config['parallel_restore']) ? [] : ['--jobs=4']),
                    ...$this->selectiveRestoreOptions(),
                ]),
                escapeshellarg($this->config['host']),
                escapeshellarg((string) $this->config['port']),
                escapeshellarg($this->config['user']),
                $role !== null ? ' --role='.escapeshellarg($role) : '',
                DatabaseOperationResult::escapeDatabaseName($this->config['database']),
                escapeshellarg($inputPath),
            ), log: $this->legacyClientLog($binary, $major));
        }

        // -v ON_ERROR_STOP=1 makes psql abort and exit non-zero on the first
        // failed statement. Without it psql skips past errors and still exits 0,
        // so a restore that recreated nothing was reported as successful. The
        // dump is written with --clean --if-exists, so the DROP statements it
        // replays are not an error when the object is absent. psql runs -c and
        // -f in order in one session, so a SET ROLE covers the whole dump.
        return new DatabaseOperationResult(command: sprintf(
            '%sPGPASSWORD=%s %s --set=ON_ERROR_STOP=1 --host=%s --port=%s --username=%s --dbname=%s%s -f %s',
            $this->sslEnvPrefix(),
            escapeshellarg($this->config['pass']),
            $this->binary('psql', $major),
            escapeshellarg($this->config['host']),
            escapeshellarg((string) $this->config['port']),
            escapeshellarg($this->config['user']),
            DatabaseOperationResult::escapeDatabaseName($this->config['database']),
            $role !== null ? ' -c '.escapeshellarg('SET ROLE '.self::quoteIdentifier($role)) : '',
            escapeshellarg($inputPath)
        ));
    }

    /**
     * Path to the libpq client binary to run for this server.
     *
     * A server gets the build of its own major when one is installed, and
     * servers below {@see LEGACY_CLIENT_MAJOR} get that build instead. Anything
     * without a matching build keeps the client on PATH.
     */
    private function binary(string $name, ?int $major): string
    {
        if ($major === null) {
            return $name;
        }

        $clientMajor = max($major, self::LEGACY_CLIENT_MAJOR);

        foreach ($this->clientBinDirs() as $directory) {
            $path = sprintf($directory, $clientMajor).'/'.$name;

            if (is_executable($path)) {
                return $path;
            }
        }

        // No versioned build on this host, as on a native install without the
        // package. The client on PATH still dumps; its output just carries the
        // forward-incompatible SET this method exists to steer around, which
        // {@see legacyClientLog()} warns about rather than failing the backup.
        return $name;
    }

    /**
     * Warn when an older server had to be handled by the client on PATH.
     *
     * A backup that runs and warns beats one that refuses: the snapshot still
     * holds the data and still restores into a server as new as the client
     * that wrote it. What it may not do is go back into the server it came
     * from, and that is worth saying at the time rather than at recovery.
     */
    private function legacyClientLog(string $binary, ?int $major): ?DatabaseOperationLog
    {
        if ($major === null || $major > self::LEGACY_CLIENT_MAJOR || str_contains($binary, '/')) {
            return null;
        }

        return new DatabaseOperationLog(
            sprintf(
                'No PostgreSQL %d client is installed, so the client on PATH was used against this PostgreSQL %d server. '
                .'If it is newer, the snapshot will not restore into a server this old.',
                self::LEGACY_CLIENT_MAJOR,
                $major,
            ),
            'warning',
        );
    }

    /**
     * Where a versioned client build lands, on Alpine and on Debian/Ubuntu.
     *
     * @return list<string>
     */
    protected function clientBinDirs(): array
    {
        return [
            '/usr/libexec/postgresql%d',
            '/usr/lib/postgresql/%d/bin',
        ];
    }

    /**
     * Major version the server reports, or null when it cannot be read.
     */
    private function serverMajorVersion(): ?int
    {
        // Unset for configs that never reach a server, such as the UI preview.
        if (empty($this->config['probe_server_version'])) {
            return null;
        }

        try {
            $version = $this->createPdo()->getAttribute(\PDO::ATTR_SERVER_VERSION);
        } catch (\PDOException) {
            return null;
        }

        // Reported as "16.15 (Debian 16.15-1.pgdg13+2)", so the leading integer is the major.
        $major = is_string($version) ? (int) $version : 0;

        return $major > 0 ? $major : null;
    }

    /**
     * Strip the --no-owner/--no-privileges portability flags when the
     * configuration asks to preserve ownership and privilege information.
     *
     * @param  array<string>  $options
     * @return array<string>
     */
    private function withPrivilegeOptions(array $options): array
    {
        if (empty($this->config['dump_privileges'])) {
            return $options;
        }

        return array_values(array_diff($options, self::PORTABILITY_OPTIONS));
    }

    /**
     * Selective restore flags for a custom-format archive.
     *
     * Prefer `--use-list` (prepared by RestoreTask): `-n` skips CREATE SCHEMA,
     * `-t` skips schema/indexes, and combining them drops the SCHEMA TOC line.
     * The `-n`/`-t` fallback never combines both for that reason.
     *
     * @return list<string>
     */
    private function selectiveRestoreOptions(): array
    {
        if (! empty($this->config['restore_use_list']) && is_string($this->config['restore_use_list'])) {
            return ['--use-list='.escapeshellarg($this->config['restore_use_list'])];
        }

        $tables = [];

        foreach ($this->config['restore_tables'] ?? [] as $table) {
            if (! is_array($table)) {
                continue;
            }

            $schema = $table['schema'] ?? null;
            $name = $table['table'] ?? null;

            if (! is_string($schema) || $schema === '' || ! is_string($name) || $name === '') {
                continue;
            }

            $tables[] = ['schema' => $schema, 'table' => $name];
        }

        // Table selection: -n schema -t name (unqualified). Never pass
        // schema-qualified -t, and never mix a global -n list with -t.
        if ($tables !== []) {
            $flags = [];

            foreach ($tables as $table) {
                $flags[] = '--schema='.escapeshellarg($table['schema']);
                $flags[] = '--table='.escapeshellarg($table['table']);
            }

            return $flags;
        }

        $flags = [];

        foreach ($this->config['restore_schemas'] ?? [] as $schema) {
            if (is_string($schema) && $schema !== '') {
                $flags[] = '--schema='.escapeshellarg($schema);
            }
        }

        return $flags;
    }

    public function prepareForRestore(string $schemaName, BackupLogger $logger, bool $forceDatabase = false): void
    {
        // DROP DATABASE runs over the connection database, so it can never
        // target the database that connection is open on. Servers with a single
        // reachable database hit this when both point at it. Checked up front:
        // the failure is a configuration conflict, not a connection problem.
        if ($forceDatabase && $schemaName === $this->connectionDatabase()) {
            throw new ConnectionException(sprintf(
                'Cannot recreate database "%s": it is also the connection database this server connects through. '
                .'Point the connection database at another database, or restore without database recreation.',
                $schemaName,
            ));
        }

        try {
            $pdo = $this->createPdo();

            // Escape double quotes for safe use in quoted PostgreSQL identifiers
            $safeIdentifier = str_replace('"', '""', $schemaName);

            $stmt = $pdo->prepare('SELECT 1 FROM pg_database WHERE datname = ?');
            $stmt->execute([$schemaName]);
            $exists = $stmt->fetchColumn();

            if ($exists) {
                $logger->log('Database exists, terminating existing connections', 'info');

                $terminateCommand = 'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = ? AND pid <> pg_backend_pid()';
                $logger->logCommand($terminateCommand, null, 0);
                $terminateStmt = $pdo->prepare($terminateCommand);
                $terminateStmt->execute([$schemaName]);

                if ($forceDatabase) {
                    $dropCommand = "DROP DATABASE IF EXISTS \"{$safeIdentifier}\"";
                    $logger->logCommand($dropCommand, null, 0);
                    $pdo->exec($dropCommand);

                    $createCommand = "CREATE DATABASE \"{$safeIdentifier}\"";
                    $logger->logCommand($createCommand, null, 0);
                    $pdo->exec($createCommand);
                }
            } else {
                $createCommand = "CREATE DATABASE \"{$safeIdentifier}\"";
                $logger->logCommand($createCommand, null, 0);
                $pdo->exec($createCommand);
            }
        } catch (\PDOException $e) {
            throw new ConnectionException("Failed to prepare database: {$e->getMessage()}", 0, $e);
        }
    }

    /**
     * The statements that hand a database about to be restored, and what the
     * restore creates inside it, to $owner. Also what the restore modals
     * preview, so what the user is shown and what runs cannot drift apart.
     *
     * `database` always runs: pg_dump only ever describes the contents of a
     * database, never the database itself. It runs before the restore so the
     * owner may create in the `public` schema, which from PostgreSQL 15 on
     * belongs to pg_database_owner.
     *
     * `role` only joins it for a portable dump: the restore then runs as the
     * owner, so everything it creates belongs to the owner from the start. A
     * privilege-preserving snapshot sets its objects' owners itself, which
     * only a role allowed to act for every one of them can replay. Reassigning
     * afterwards is not an option: REASSIGN OWNED BY moves shared objects
     * cluster-wide, and PostgreSQL refuses it outright for the bootstrap
     * superuser, the role most servers are connected as.
     *
     * @return array{database: string, role?: string}
     */
    public static function ownershipStatements(string $schemaName, string $owner, bool $preservesPrivileges): array
    {
        $statements = [
            'database' => sprintf('ALTER DATABASE %s OWNER TO %s', self::quoteIdentifier($schemaName), self::quoteIdentifier($owner)),
        ];

        if (! $preservesPrivileges) {
            $statements['role'] = sprintf('SET ROLE %s', self::quoteIdentifier($owner));
        }

        return $statements;
    }

    /**
     * Hand the database to $username ahead of {@see restore()}, and for a
     * portable dump make that restore run as $username.
     */
    public function transferOwnership(string $schemaName, string $username, BackupLogger $logger): void
    {
        $statements = self::ownershipStatements($schemaName, $username, ! empty($this->config['dump_privileges']));

        try {
            $logger->logCommand($statements['database'], null, 0);
            $this->createPdo()->exec($statements['database']);
        } catch (\PDOException $e) {
            throw new ConnectionException(
                "Failed to transfer ownership: {$e->getMessage()}".$this->roleMembershipHint($e, $username),
                0,
                $e,
            );
        }

        if (! isset($statements['role'])) {
            $logger->log('Snapshot carries its own ownership information, leaving the owners of the restored objects untouched');

            return;
        }

        $this->config['restore_role'] = $username;
    }

    /**
     * A connection user short of superuser, as on RDS, Azure or Cloud SQL, may
     * only hand a database to a role it can SET ROLE to. PostgreSQL 16+ words
     * the refusal "must be able to SET ROLE", older servers "must be member of
     * role"; creating the role is not enough from 16 on, as CREATEROLE only
     * grants ADMIN on it.
     */
    private function roleMembershipHint(\PDOException $e, string $owner): string
    {
        if (! str_contains($e->getMessage(), 'must be able to SET ROLE')
            && ! str_contains($e->getMessage(), 'must be member of role')) {
            return '';
        }

        return sprintf(
            '. Grant the owner role to the user Databasement connects as: GRANT %s TO %s;',
            self::quoteIdentifier($owner),
            self::quoteIdentifier((string) $this->config['user']),
        );
    }

    private static function quoteIdentifier(string $identifier): string
    {
        return '"'.str_replace('"', '""', $identifier).'"';
    }

    public function listDatabases(): array
    {
        $pdo = $this->createPdo();

        $statement = $pdo->query('SELECT datname FROM pg_database WHERE datistemplate = false');
        if ($statement === false) {
            throw new \RuntimeException('Failed to execute query: SELECT datname FROM pg_database');
        }

        $databases = $statement->fetchAll(\PDO::FETCH_COLUMN, 0);

        return array_values(array_filter($databases, fn ($db) => ! in_array($db, self::EXCLUDED_DATABASES)));
    }

    public function testConnection(): array
    {
        return $this->probeConnection($this->getQueryCommand('SELECT version();'), function (ProcessResult $result, int $durationMs): array {
            $version = trim($result->output());

            // Get SSL status (non-critical, ignore failures)
            $sslCommand = $this->getQueryCommand(
                "SELECT CASE WHEN ssl THEN 'yes' ELSE 'no' END FROM pg_stat_ssl WHERE pid = pg_backend_pid();"
            );

            try {
                $sslResult = Process::timeout(10)->run($sslCommand);
                $ssl = $sslResult->successful() ? trim($sslResult->output()) : 'unknown';
            } catch (ProcessTimedOutException) {
                $ssl = 'unknown';
            }

            return $this->connectionSucceededWithInfo($durationMs, ['dbms' => $version, 'ssl' => $ssl]);
        });
    }

    /**
     * Admin connection, used for work that cannot run inside the target
     * database itself (enumerating databases, dropping and recreating one).
     * Defaults to `postgres` unless the server names another database it
     * can actually reach.
     */
    protected function createPdo(): \PDO
    {
        return $this->createPdoForDatabase($this->connectionDatabase());
    }

    private function connectionDatabase(): string
    {
        return self::resolveConnectionDatabase($this->config);
    }

    /**
     * The database a connection opens on, falling back to `postgres` when the
     * server names none. Whitespace-only input is treated as naming none: a
     * blank dbname reaches libpq as a database that cannot exist, so trimming
     * here keeps a stray space from turning into an opaque connection error.
     *
     * @param  array<string, mixed>  $config
     */
    public static function resolveConnectionDatabase(array $config): string
    {
        $configured = $config['connection_database'] ?? null;
        $configured = is_string($configured) ? trim($configured) : '';

        return $configured !== ''
            ? $configured
            : self::DEFAULT_CONNECTION_DATABASE;
    }

    protected function createPdoForDatabase(string $database): \PDO
    {
        $dsn = sprintf('pgsql:host=%s;port=%d;dbname=%s', $this->config['host'], $this->config['port'], $database);

        if (! empty($this->config['ssl_enabled'])) {
            // Force TLS without verifying the server certificate, matching the CLI's PGSSLMODE.
            $dsn .= ';sslmode=require';
        }

        $timeout = (int) ($this->config['connect_timeout'] ?? 30);
        $dsn .= ';connect_timeout='.$timeout;

        return new \PDO($dsn, $this->config['user'], $this->config['pass'], [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_TIMEOUT => $timeout,
        ]);
    }

    private function getQueryCommand(string $query): string
    {
        return sprintf(
            '%sPGPASSWORD=%s psql --host=%s --port=%s --user=%s --dbname=%s -t -c %s',
            $this->sslEnvPrefix(),
            escapeshellarg($this->config['pass']),
            escapeshellarg($this->config['host']),
            escapeshellarg((string) $this->config['port']),
            escapeshellarg($this->config['user']),
            DatabaseOperationResult::escapeDatabaseName($this->config['database']),
            escapeshellarg($query)
        );
    }
}
