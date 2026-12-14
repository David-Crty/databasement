<?php

use App\Enums\CompressionType;
use App\Enums\DatabaseType;
use App\Enums\SnapshotFileStatus;
use App\Exceptions\Backup\JobCancelledException;
use App\Exceptions\Backup\VolumeTransferException;
use App\Facades\AppConfig;
use App\Services\Backup\BackupTask;
use App\Services\Backup\Compressors\CompressorFactory;
use App\Services\Backup\Databases\DatabaseInterface;
use App\Services\Backup\Databases\DatabaseProvider;
use App\Services\Backup\DTO\BackupConfig;
use App\Services\Backup\DTO\BackupResult;
use App\Services\Backup\DTO\DatabaseConnectionConfig;
use App\Services\Backup\DTO\DatabaseOperationResult;
use App\Services\Backup\DTO\VolumeConfig;
use App\Services\Backup\Filesystems\FilesystemProvider;
use App\Services\Backup\InMemoryBackupLogger;
use App\Services\Backup\PostScriptRunner;
use App\Services\Backup\ShellProcessor;
use App\Services\SshTunnelService;
use Illuminate\Support\Sleep;
use Tests\Support\TestShellProcessor;

beforeEach(function () {
    $this->shellProcessor = new TestShellProcessor;
    $this->compressorFactory = new CompressorFactory($this->shellProcessor);

    $this->filesystemProvider = Mockery::mock(FilesystemProvider::class);
    $this->sshTunnelService = Mockery::mock(SshTunnelService::class);
    $this->sshTunnelService->shouldReceive('isActive')->andReturn(false);

    $this->tempDir = tempTestPath('backup-task-test');
    mkdir($this->tempDir, 0777, true);
    AppConfig::set('backup.working_directory', $this->tempDir);
    AppConfig::set('backup.compression', 'gzip');
});

function buildMockDatabaseProvider(): DatabaseProvider
{
    $mockHandler = Mockery::mock(DatabaseInterface::class);
    $mockHandler->shouldReceive('dump')
        ->once()
        ->andReturnUsing(fn (string $outputPath) => new DatabaseOperationResult(
            command: "echo 'fake dump' > ".escapeshellarg($outputPath),
        ));

    $mockFactory = Mockery::mock(DatabaseProvider::class);
    $mockFactory->shouldReceive('makeFromConfig')
        ->once()
        ->andReturn($mockHandler);

    return $mockFactory;
}

function buildDbConfig(string $name = 'Test Server'): DatabaseConnectionConfig
{
    return new DatabaseConnectionConfig(
        databaseType: DatabaseType::MYSQL,
        serverName: $name,
        host: 'localhost',
        port: 3306,
        username: 'root',
        password: 'secret',
    );
}

function buildVolumeConfig(): VolumeConfig
{
    return new VolumeConfig(
        type: 'local',
        name: 'Test Volume',
        config: ['root' => '/tmp/backups'],
    );
}

/**
 * The task wired to this file's fakes, with any of them swapped for the test.
 */
function makeBackupTask(
    DatabaseProvider $provider,
    ?ShellProcessor $shellProcessor = null,
    ?CompressorFactory $compressorFactory = null,
    ?SshTunnelService $sshTunnelService = null,
): BackupTask {
    return new BackupTask(
        $provider,
        $shellProcessor ?? test()->shellProcessor,
        test()->filesystemProvider,
        $compressorFactory ?? test()->compressorFactory,
        $sshTunnelService ?? test()->sshTunnelService,
        new PostScriptRunner,
    );
}

function buildBackupConfig(?string $workingDirectory = null): BackupConfig
{
    return new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory ?? test()->tempDir.'/execute-test-'.uniqid(),
    );
}

test('execute returns BackupResult with filename, fileSize, and checksum', function () {
    $mockProvider = buildMockDatabaseProvider();

    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    expect($result)->toBeInstanceOf(BackupResult::class)
        ->and($result->filename)->toContain('Test-Server-myapp-')
        ->and($result->filename)->toEndWith('.sql.gz')
        ->and($result->fileSize)->toBeGreaterThan(0)
        ->and($result->checksum)->toMatch('/^[a-f0-9]{64}$/');
});

test('two backups of the same database started in the same second get their own file', function () {
    $this->freezeSecond();
    test()->filesystemProvider->shouldReceive('transferFromConfig')->twice();

    $filenames = collect([1, 2])->map(function () {
        $config = buildBackupConfig();
        mkdir($config->workingDirectory, 0755, true);

        return makeBackupTask(buildMockDatabaseProvider())->execute($config, new InMemoryBackupLogger)->filename;
    });

    expect($filenames->unique())->toHaveCount(2);
});

test('execute pipes a dump written to stdout straight into the compressor', function () {
    $mockHandler = Mockery::mock(DatabaseInterface::class);
    $mockHandler->shouldReceive('dump')->once()->andReturn(
        new DatabaseOperationResult(command: 'mariadb-dump myapp', writesToStdout: true),
    );

    $mockProvider = Mockery::mock(DatabaseProvider::class);
    $mockProvider->shouldReceive('makeFromConfig')->once()->andReturn($mockHandler);

    $this->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    expect($this->shellProcessor->getCommands())->toBe([
        "{ ( mariadb-dump myapp ); echo \$? > 'dump.sql.gz.status'; } | gzip -6 -c > 'dump.sql.gz' && exit \"\$(cat 'dump.sql.gz.status')\"",
    ])
        ->and($result->filename)->toEndWith('.sql.gz');
});

test('execute establishes SSH tunnel when server requires it', function () {
    $dbConfig = new DatabaseConnectionConfig(
        databaseType: DatabaseType::MYSQL,
        serverName: 'MySQL via SSH',
        host: 'private-db.internal',
        port: 3306,
        username: 'root',
        password: 'secret',
        sshConfig: [
            'host' => 'ssh.example.com',
            'port' => 22,
            'username' => 'deploy',
            'auth_type' => 'password',
            'password' => 'sshpass',
            'private_key' => null,
            'key_passphrase' => null,
        ],
    );

    $mockHandler = Mockery::mock(DatabaseInterface::class);
    $mockHandler->shouldReceive('dump')
        ->once()
        ->andReturnUsing(fn (string $outputPath) => new DatabaseOperationResult(
            command: "echo 'fake dump' > ".escapeshellarg($outputPath),
        ));

    $mockProvider = Mockery::mock(DatabaseProvider::class);
    $mockProvider->shouldReceive('makeFromConfig')
        ->once()
        ->with(
            Mockery::on(fn ($c) => $c->host === 'private-db.internal'),
            'myapp',
            '127.0.0.1',
            54321,
            null, null, null, false, [],
        )
        ->andReturn($mockHandler);

    $this->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $sshTunnelService = Mockery::mock(SshTunnelService::class);
    $sshTunnelService->shouldReceive('establishFromConfig')
        ->once()
        ->with(
            Mockery::on(fn ($c) => $c['host'] === 'ssh.example.com'),
            'private-db.internal',
            3306
        )
        ->andReturn(['host' => '127.0.0.1', 'port' => 54321]);
    $sshTunnelService->shouldReceive('isActive')->andReturn(true);
    $sshTunnelService->shouldReceive('close')->once();

    $backupTask = makeBackupTask($mockProvider, sshTunnelService: $sshTunnelService);

    $workingDirectory = $this->tempDir.'/ssh-test-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    $config = new BackupConfig(
        database: $dbConfig,
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
    );

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    expect($result)->toBeInstanceOf(BackupResult::class);
});

test('execute uses server host and port, and the excluded tables, when no SSH tunnel is needed', function () {
    $mockHandler = Mockery::mock(DatabaseInterface::class);
    $mockHandler->shouldReceive('dump')
        ->once()
        ->andReturnUsing(fn (string $outputPath) => new DatabaseOperationResult(
            command: "echo 'fake dump' > ".escapeshellarg($outputPath),
        ));

    $mockProvider = Mockery::mock(DatabaseProvider::class);
    $mockProvider->shouldReceive('makeFromConfig')
        ->once()
        ->with(
            Mockery::type(DatabaseConnectionConfig::class),
            'myapp',
            'localhost',
            3306,
            null, null, null, false, ['audit_log'],
        )
        ->andReturn($mockHandler);

    $this->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $config = new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: test()->tempDir.'/execute-test-'.uniqid(),
        excludedTables: ['audit_log'],
    );
    mkdir($config->workingDirectory, 0755, true);

    $backupTask->execute($config, new InMemoryBackupLogger);
});

test('execute cleans up working directory on success', function () {
    $mockProvider = buildMockDatabaseProvider();

    $this->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    $backupTask->execute($config, new InMemoryBackupLogger);

    expect(is_dir($config->workingDirectory))->toBeFalse();
});

test('execute cleans up working directory on failure', function () {
    $mockHandler = Mockery::mock(DatabaseInterface::class);
    $mockHandler->shouldReceive('dump')
        ->once()
        ->andReturn(new DatabaseOperationResult(command: 'false'));

    $mockProvider = Mockery::mock(DatabaseProvider::class);
    $mockProvider->shouldReceive('makeFromConfig')
        ->once()
        ->andReturn($mockHandler);

    $shellProcessor = Mockery::mock(\App\Services\Backup\ShellProcessor::class);
    $shellProcessor->shouldReceive('setLogger')->once();
    $shellProcessor->shouldReceive('process')
        ->once()
        ->andThrow(new \App\Exceptions\ShellProcessFailed('Command failed'));

    $backupTask = makeBackupTask($mockProvider, shellProcessor: $shellProcessor);

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    expect(fn () => $backupTask->execute($config, new InMemoryBackupLogger))
        ->toThrow(\App\Exceptions\ShellProcessFailed::class);

    expect(is_dir($config->workingDirectory))->toBeFalse();
});

test('execute uses custom compression type and level', function () {
    $mockHandler = Mockery::mock(DatabaseInterface::class);
    $mockHandler->shouldReceive('dump')
        ->once()
        ->andReturnUsing(fn (string $outputPath) => new DatabaseOperationResult(
            command: "echo 'fake dump' > ".escapeshellarg($outputPath),
        ));

    $mockProvider = Mockery::mock(DatabaseProvider::class);
    $mockProvider->shouldReceive('makeFromConfig')
        ->once()
        ->andReturn($mockHandler);

    $this->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $workingDirectory = $this->tempDir.'/compression-test-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    $config = new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
        compressionType: CompressionType::ZSTD,
        compressionLevel: 5,
    );

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    expect($result->filename)->toEndWith('.sql.zst');

    // Verify zstd command was used with level 5
    $zstdCommands = array_filter(
        $this->shellProcessor->getCommands(),
        fn (string $cmd) => str_starts_with($cmd, 'zstd'),
    );
    expect($zstdCommands)->not->toBeEmpty();
    expect(array_values($zstdCommands)[0])->toContain('-5');
});

test('execute runs post-backup script with backup variables after successful backup', function () {
    $mockProvider = buildMockDatabaseProvider();

    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $workingDirectory = $this->tempDir.'/post-script-test-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    $config = new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
        postBackupScript: 'echo "$BACKUP_FILENAME"',
    );

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    $commands = $this->shellProcessor->getCommands();
    $lastEnv = end($this->shellProcessor->executedEnv);

    expect($result)->toBeInstanceOf(BackupResult::class)
        ->and($commands)->not->toBeEmpty()
        ->and(end($commands))->toContain('post-backup-script.sh')
        ->and(count($commands))->toBeGreaterThan(1)
        ->and($lastEnv)->toHaveKey('BACKUP_DATABASE_NAME', 'myapp')
        ->and($lastEnv)->toHaveKey('BACKUP_FILENAME')
        ->and($lastEnv)->toHaveKey('BACKUP_CHECKSUM');
});

test('execute skips post-backup script when none configured', function () {
    $mockProvider = buildMockDatabaseProvider();

    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $workingDirectory = $this->tempDir.'/post-script-none-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    $config = new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
        postBackupScript: '   ',
    );

    $backupTask->execute($config, new InMemoryBackupLogger);

    $commands = $this->shellProcessor->getCommands();
    expect(collect($commands)->contains(fn ($cmd) => str_contains($cmd, 'post-backup-script.sh')))->toBeFalse();
});

test('execute logs warning and continues when post-backup script fails', function () {
    $mockProvider = buildMockDatabaseProvider();

    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $throwingShellProcessor = new class extends TestShellProcessor
    {
        public function process(string $command, array $env = [], ?string $workingDirectory = null): string
        {
            if (str_contains($command, 'post-backup-script.sh')) {
                throw new \App\Exceptions\ShellProcessFailed('Script exited with code 1');
            }

            return parent::process($command, $env, $workingDirectory);
        }
    };

    $compressorFactory = new CompressorFactory($throwingShellProcessor);

    $backupTask = makeBackupTask($mockProvider, shellProcessor: $throwingShellProcessor, compressorFactory: $compressorFactory);

    $workingDirectory = $this->tempDir.'/post-script-fail-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    $logger = new InMemoryBackupLogger;

    $config = new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
        postBackupScript: 'exit 1',
    );

    $result = $backupTask->execute($config, $logger);

    expect($result)->toBeInstanceOf(BackupResult::class);

    $warningLogs = array_filter($logger->getLogs(), fn ($log) => ($log['level'] ?? '') === 'warning');
    expect($warningLogs)->not->toBeEmpty();
});

test('execute deletes the uploaded copies of a job cancelled after its upload', function () {
    $uploaded = null;
    test()->filesystemProvider->shouldReceive('transferFromConfig')->once()
        ->andReturnUsing(function ($volume, $source, string $destination) use (&$uploaded) {
            $uploaded = $destination;
        });
    $filesystem = Mockery::mock(\League\Flysystem\Filesystem::class);
    $filesystem->shouldReceive('fileExists')->andReturnTrue();
    $filesystem->shouldReceive('delete')->once()->with(Mockery::on(function (string $path) use (&$uploaded) {
        return $path === $uploaded;
    }));
    test()->filesystemProvider->shouldReceive('getForVolumeConfig')->once()->andReturn($filesystem);

    $cancellingShellProcessor = new class extends TestShellProcessor
    {
        public function process(string $command, array $env = [], ?string $workingDirectory = null): string
        {
            if (str_contains($command, 'post-backup-script.sh')) {
                throw new \App\Exceptions\Backup\JobCancelledException;
            }

            return parent::process($command, $env, $workingDirectory);
        }
    };

    $backupTask = makeBackupTask(buildMockDatabaseProvider(), shellProcessor: $cancellingShellProcessor, compressorFactory: new CompressorFactory($cancellingShellProcessor));

    $workingDirectory = $this->tempDir.'/cancelled-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    expect(fn () => $backupTask->execute(new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
        postBackupScript: 'sleep 60',
    ), new InMemoryBackupLogger))->toThrow(\App\Exceptions\Backup\JobCancelledException::class);
});

test('execute prepends backup path with date variables to filename', function () {
    $mockProvider = buildMockDatabaseProvider();

    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = makeBackupTask($mockProvider);

    $workingDirectory = $this->tempDir.'/path-test-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    $config = new BackupConfig(
        database: buildDbConfig(),
        volumes: [buildVolumeConfig()],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
        backupPath: 'backups/{year}/{month}',
    );

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    $expectedPrefix = 'backups/'.now()->format('Y').'/'.now()->format('m').'/';
    expect($result->filename)->toStartWith($expectedPrefix)
        ->and($result->filename)->toContain('Test-Server-myapp-');
});

function buildQuotaBackupTask(): BackupTask
{
    return makeBackupTask(buildMockDatabaseProvider());
}

/**
 * @param  array<string, mixed>  $volumeConfig
 */
function buildQuotaConfig(array $volumeConfig, ?int $volumeUsedBytes): BackupConfig
{
    $workingDirectory = test()->tempDir.'/quota-test-'.uniqid();
    mkdir($workingDirectory, 0755, true);

    return new BackupConfig(
        database: buildDbConfig(),
        volumes: [new VolumeConfig(type: 'local', name: 'R2 Bucket', config: $volumeConfig, usedBytes: $volumeUsedBytes)],
        databaseName: 'myapp',
        workingDirectory: $workingDirectory,
    );
}

test('execute aborts before upload when the backup would exceed the volume storage limit', function () {
    // The upload must never be attempted once the quota is blown.
    test()->filesystemProvider->shouldReceive('transferFromConfig')->never();

    $backupTask = buildQuotaBackupTask();
    $config = buildQuotaConfig(['max_storage_bytes' => 10], volumeUsedBytes: 9);

    expect(fn () => $backupTask->execute($config, new InMemoryBackupLogger))
        ->toThrow(\App\Exceptions\Backup\VolumeTransferException::class);
});

test('execute uploads when the backup fits within the limit or usage is unknown', function (?int $volumeUsedBytes, int $limit) {
    // Fits under the limit, or (remote agent) usage is unknown — volumeUsedBytes
    // is null so the limit cannot be enforced. Either way the upload proceeds.
    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = buildQuotaBackupTask();
    $config = buildQuotaConfig(['max_storage_bytes' => $limit], volumeUsedBytes: $volumeUsedBytes);

    expect($backupTask->execute($config, new InMemoryBackupLogger))->toBeInstanceOf(BackupResult::class);
})->with([
    'fits within limit' => [0, 1024 ** 3],
    'usage unknown (agent)' => [null, 10],
]);

test('execute uploads and returns a warning when over the limit in notify-only mode', function () {
    // Over the limit but notify-only: the upload still happens and the result
    // carries the overage message so the job can notify the user.
    test()->filesystemProvider->shouldReceive('transferFromConfig')->once();

    $backupTask = buildQuotaBackupTask();
    $config = buildQuotaConfig(
        ['max_storage_bytes' => 10, 'max_storage_notify_only' => true],
        volumeUsedBytes: 9,
    );

    $result = $backupTask->execute($config, new InMemoryBackupLogger);

    expect($result)->toBeInstanceOf(BackupResult::class)
        ->and($result->storageWarnings())->toHaveCount(1)
        ->and($result->storageWarnings()[0]->storageWarning)->toContain('R2 Bucket');
});

test('execute retries a failed upload without dumping again', function () {
    Sleep::fake();
    $attempts = 0;
    test()->filesystemProvider->shouldReceive('transferFromConfig')->times(3)
        ->andReturnUsing(function () use (&$attempts) {
            if (++$attempts < 3) {
                throw new RuntimeException('Connection reset by peer');
            }
        });
    test()->filesystemProvider->shouldReceive('getForVolumeConfig')->never();

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    $result = makeBackupTask(buildMockDatabaseProvider())->execute($config, new InMemoryBackupLogger);

    expect($result->volumeResults[0]->status)->toBe(SnapshotFileStatus::Completed);
    Sleep::assertSequence([Sleep::for(30)->seconds(), Sleep::for(2)->minutes()]);
});

test('execute stops retrying an upload when the job is cancelled during the backoff', function () {
    Sleep::fake();
    test()->filesystemProvider->shouldReceive('transferFromConfig')->once()
        ->andThrow(new RuntimeException('Connection reset by peer'));
    $filesystem = Mockery::mock(\League\Flysystem\Filesystem::class);
    $filesystem->shouldReceive('fileExists')->andReturnTrue();
    $filesystem->shouldReceive('delete')->once();
    test()->filesystemProvider->shouldReceive('getForVolumeConfig')->once()->andReturn($filesystem);

    $cancellingLogger = new class extends InMemoryBackupLogger
    {
        public function log(string $message, string $level = 'info', ?array $context = null): void
        {
            if (str_starts_with($message, 'Retrying transfer')) {
                throw new JobCancelledException;
            }

            parent::log($message, $level, $context);
        }
    };

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    expect(fn () => makeBackupTask(buildMockDatabaseProvider())->execute($config, $cancellingLogger))
        ->toThrow(JobCancelledException::class);
});

test('execute deletes the partial file a failed upload leaves on its volume once its retries run out', function () {
    Sleep::fake();
    $uploaded = null;
    test()->filesystemProvider->shouldReceive('transferFromConfig')->times(4)
        ->andReturnUsing(function ($volume, $source, string $destination) use (&$uploaded) {
            $uploaded = $destination;

            throw new RuntimeException('No space left on device');
        });
    $filesystem = Mockery::mock(\League\Flysystem\Filesystem::class);
    $filesystem->shouldReceive('fileExists')->andReturnTrue();
    $filesystem->shouldReceive('delete')->once()->with(Mockery::on(function (string $path) use (&$uploaded) {
        return $path === $uploaded;
    }));
    test()->filesystemProvider->shouldReceive('getForVolumeConfig')->once()->andReturn($filesystem);

    $config = buildBackupConfig();
    mkdir($config->workingDirectory, 0755, true);

    expect(fn () => makeBackupTask(buildMockDatabaseProvider())->execute($config, new InMemoryBackupLogger))
        ->toThrow(VolumeTransferException::class);

    Sleep::assertSequence([Sleep::for(30)->seconds(), Sleep::for(2)->minutes(), Sleep::for(5)->minutes()]);
});
