<?php

use App\Actions\Backup\TriggerBackupAction;
use App\Actions\Backup\TriggerBackupsAction;
use App\Enums\BackupDiscoveryState;
use App\Models\Backup;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Services\Backup\DTO\TriggerBackupResult;
use Illuminate\Support\Facades\Queue;

test('it triggers each configuration, only the databases picked for it when given', function () {
    Queue::fake();
    $server = DatabaseServer::factory()->withoutBackups()->create();
    $first = Backup::factory()->for($server)->selected(['app', 'users'])->create();
    $second = Backup::factory()->for($server)->selected(['logs'])->create();

    $result = TriggerBackupsAction::run([$first, $second], null, [$first->id => ['users']]);

    expect($result->startedCount())->toBe(2)
        ->and($result->failedCount())->toBe(0)
        ->and(Snapshot::orderBy('database_name')->pluck('database_name')->all())->toBe(['logs', 'users']);
});

test('a configuration that cannot start is reported without stopping the others', function () {
    $server = DatabaseServer::factory()->withoutBackups()->create();
    $backups = Backup::factory()->count(3)->for($server)->create();
    TriggerBackupAction::shouldRun()->times(3)->andReturnUsing(
        fn () => throw new RuntimeException('Volume is full'),
        fn () => new TriggerBackupResult([], BackupDiscoveryState::Dispatched),
        fn () => new TriggerBackupResult([new Snapshot], BackupDiscoveryState::NotNeeded),
    );

    $result = TriggerBackupsAction::run($backups);

    expect($result->outcomes[0]['error'])->toBe('Volume is full')
        ->and($result->failedCount())->toBe(1)
        ->and($result->waitingCount())->toBe(1)
        ->and($result->startedCount())->toBe(1)
        ->and($result->has(BackupDiscoveryState::Dispatched))->toBeTrue()
        ->and($result->has(BackupDiscoveryState::AlreadyRunning))->toBeFalse();
});
