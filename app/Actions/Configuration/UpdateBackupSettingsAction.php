<?php

namespace App\Actions\Configuration;

use App\Facades\AppConfig;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Lorisleiva\Actions\Concerns\AsFake;
use Lorisleiva\Actions\Concerns\AsObject;

class UpdateBackupSettingsAction
{
    use AsFake, AsObject;

    /**
     * Store the given backup settings, keyed by their AppConfig key.
     *
     * Workers resolve retry_after from the job timeout when they boot (see
     * App\Support\QueueTimeouts), so a changed timeout only reaches them on
     * restart. The flag is read between jobs, so nothing in flight is cut off.
     *
     * @param  array<string, mixed>  $settings
     */
    public function handle(array $settings): void
    {
        DB::transaction(function () use ($settings): void {
            $previousJobTimeout = (int) AppConfig::get('backup.job_timeout');

            foreach ($settings as $key => $value) {
                AppConfig::set($key, $value);
            }

            if (array_key_exists('backup.job_timeout', $settings) && $previousJobTimeout !== (int) $settings['backup.job_timeout']) {
                DB::afterCommit(fn () => Artisan::call('queue:restart'));
            }
        });
    }
}
