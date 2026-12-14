<?php

use App\Actions\Configuration\UpdateBackupSettingsAction;
use App\Facades\AppConfig;
use Illuminate\Support\Facades\Cache;

test('it stores the given settings', function () {
    UpdateBackupSettingsAction::run(['backup.compression' => 'zstd', 'backup.compression_level' => 10]);

    expect(AppConfig::get('backup.compression'))->toBe('zstd')
        ->and(AppConfig::get('backup.compression_level'))->toBe(10);
});

test('changing the job timeout tells running workers to restart', function () {
    // Workers resolve retry_after from the job timeout when they boot, so the
    // new value only reaches them once they restart.
    Cache::forget('illuminate:queue:restart');

    UpdateBackupSettingsAction::run(['backup.job_timeout' => 3600]);

    expect(Cache::get('illuminate:queue:restart'))->not->toBeNull();
});

test('saving an unchanged timeout or other settings leaves workers running', function () {
    Cache::forget('illuminate:queue:restart');

    UpdateBackupSettingsAction::run(['backup.job_timeout' => (int) AppConfig::get('backup.job_timeout'), 'backup.compression_level' => 9]);

    expect(Cache::get('illuminate:queue:restart'))->toBeNull();
});
