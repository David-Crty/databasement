<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Actions\Configuration\UpdateBackupSettingsAction;
use App\Enums\CompressionType;
use App\Facades\AppConfig;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\ShowBackupConfigurationRequest;
use App\Http\Requests\Web\Configuration\UpdateBackupConfigurationRequest;
use App\Http\Resources\Web\Configuration\BackupScheduleResource;
use App\Http\Toast;
use App\Models\BackupSchedule;
use App\Queries\BackupScheduleQuery;
use App\Support\Formatters;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class BackupConfigurationController extends Controller
{
    /**
     * The hook scripts may carry credentials, so only those who may change
     * them (super admins) receive them.
     */
    public function edit(ShowBackupConfigurationRequest $request): Response
    {
        $managePostScripts = $request->user()->can('managePostScripts', BackupSchedule::class);
        $cleanupCron = (string) AppConfig::get('backup.cleanup_cron');
        $verifyFilesCron = (string) AppConfig::get('backup.verify_files_cron');

        return Inertia::render('configuration/backup', [
            'schedules' => fn () => BackupScheduleResource::list(BackupScheduleQuery::withUsage()->get()),
            'settings' => [
                'working_directory' => (string) AppConfig::get('backup.working_directory'),
                'compression' => (string) AppConfig::get('backup.compression'),
                'compression_level' => (int) AppConfig::get('backup.compression_level'),
                'compression_multithread' => (bool) AppConfig::get('backup.compression_multithread'),
                'job_timeout' => (int) AppConfig::get('backup.job_timeout'),
                'job_tries' => (int) AppConfig::get('backup.job_tries'),
                'job_backoff' => (int) AppConfig::get('backup.job_backoff'),
                'cleanup_cron' => $cleanupCron,
                'verify_files' => (bool) AppConfig::get('backup.verify_files'),
                'verify_files_cron' => $verifyFilesCron,
                'post_backup_script' => $managePostScripts ? (string) AppConfig::get('backup.post_backup_script') : null,
                'post_restore_script' => $managePostScripts ? (string) AppConfig::get('backup.post_restore_script') : null,
            ],
            'cronDescriptions' => [
                'cleanup_cron' => Formatters::cronTranslation($cleanupCron),
                'verify_files_cron' => Formatters::cronTranslation($verifyFilesCron),
            ],
            'compressionOptions' => array_map(fn (CompressionType $type) => [
                'value' => $type->value,
                'label' => $type->value,
                'maxLevel' => $type->maxLevel(),
                'multithreading' => $type->supportsMultithreading(),
            ], CompressionType::cases()),
            'can' => [
                'manage' => $request->user()->can('manageSettings', BackupSchedule::class),
                'createSchedule' => $request->user()->can('create', BackupSchedule::class),
                'managePostScripts' => $managePostScripts,
            ],
        ]);
    }

    public function update(UpdateBackupConfigurationRequest $request): RedirectResponse
    {
        UpdateBackupSettingsAction::run($request->settings());

        Toast::success(__('Backup configuration saved.'));

        return back();
    }
}
