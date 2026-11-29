<?php

use App\Exceptions\Backup\UnsupportedDatabaseTypeException;
use App\Services\Backup\Databases\RedisDatabase;
use App\Services\Backup\DTO\DatabaseOperationResult;
use Illuminate\Support\Facades\Process;

beforeEach(function () {
    $this->db = new RedisDatabase;
    $this->db->setConfig([
        'host' => 'redis.example.com',
        'port' => 6379,
        'user' => '',
        'pass' => '',
    ]);
});

test('listDatabases returns all', function () {
    expect($this->db->listDatabases())->toBe(['all']);
});

test('dump produces redis-cli rdb command', function () {
    $result = $this->db->dump('/tmp/dump.rdb');

    expect($result)->toBeInstanceOf(DatabaseOperationResult::class)
        ->and($result->command)->toBe("redis-cli -h 'redis.example.com' -p '6379' --no-auth-warning --rdb -")
        ->and($result->writesToStdout)->toBeTrue();
});

test('dump includes auth flags when credentials provided', function () {
    $db = new RedisDatabase;
    $db->setConfig([
        'host' => 'redis.example.com',
        'port' => 6379,
        'user' => 'myuser',
        'pass' => 'secret',
    ]);

    $result = $db->dump('/tmp/dump.rdb');

    expect($result->command)
        ->toBe("redis-cli -h 'redis.example.com' -p '6379' --user 'myuser' --pass 'secret' --no-auth-warning --rdb -");
});

test('dump includes password only when no username', function () {
    $db = new RedisDatabase;
    $db->setConfig([
        'host' => 'redis.example.com',
        'port' => 6379,
        'user' => '',
        'pass' => 'secret',
    ]);

    $result = $db->dump('/tmp/dump.rdb');

    expect($result->command)
        ->toBe("redis-cli -h 'redis.example.com' -p '6379' --pass 'secret' --no-auth-warning --rdb -");
});

test('dump, ping and info commands use TLS when ssl_enabled is true', function () {
    Process::fake([
        '*PING' => Process::result(output: 'PONG'),
        '*INFO server' => Process::result(output: 'redis_version:7.2.0'),
    ]);

    $db = new RedisDatabase;
    $db->setConfig([
        'host' => 'redis.example.com',
        'port' => 6379,
        'ssl_enabled' => true,
    ]);

    expect($db->dump('/tmp/dump.rdb')->command)
        ->toBe("redis-cli -h 'redis.example.com' -p '6379' --tls --insecure --no-auth-warning --rdb -");

    $db->testConnection();

    Process::assertRanTimes(fn ($process) => str_contains($process->command, '--tls --insecure'), 2);
});

test('restore throws unsupported exception', function () {
    expect(fn () => $this->db->restore('/tmp/dump.rdb'))
        ->toThrow(UnsupportedDatabaseTypeException::class);
});

test('prepareForRestore throws unsupported exception', function () {
    $logger = Mockery::mock(\App\Contracts\BackupLogger::class);

    expect(fn () => $this->db->prepareForRestore('all', $logger))
        ->toThrow(UnsupportedDatabaseTypeException::class);
});

test('testConnection returns success with server info', function () {
    Process::fake([
        '*PING' => Process::result(output: 'PONG'),
        '*INFO*' => Process::result(output: "redis_version:7.2.4\nused_memory_human:1.5M\nos:Linux 6.1"),
    ]);

    $result = $this->db->testConnection();

    expect($result['success'])->toBeTrue()
        ->and($result['message'])->toBe('Connection successful')
        ->and($result['details'])->toHaveKey('ping_ms')
        ->and($result['details']['output'])->toContain('Redis 7.2.4');
});

test('testConnection returns failure when process fails', function () {
    Process::fake([
        '*' => Process::result(exitCode: 1, errorOutput: 'Could not connect to Redis'),
    ]);

    $result = $this->db->testConnection();

    expect($result['success'])->toBeFalse()
        ->and($result['message'])->toContain('Could not connect to Redis');
});

test('testConnection returns failure when ping response is unexpected', function () {
    Process::fake([
        '*' => Process::result(output: 'LOADING Redis is loading the dataset in memory'),
    ]);

    $result = $this->db->testConnection();

    expect($result['success'])->toBeFalse()
        ->and($result['message'])->toContain('Unexpected response from Redis server');
});
