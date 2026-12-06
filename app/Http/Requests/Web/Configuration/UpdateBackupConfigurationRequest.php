<?php

namespace App\Http\Requests\Web\Configuration;

use App\Enums\CompressionType;
use App\Http\Requests\Web\Configuration\Concerns\ValidatesCronExpressions;
use App\Models\BackupSchedule;
use App\Rules\SafePath;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBackupConfigurationRequest extends FormRequest
{
    use ValidatesCronExpressions;

    private const array SETTINGS = [
        'working_directory' => 'backup.working_directory',
        'compression' => 'backup.compression',
        'compression_level' => 'backup.compression_level',
        'compression_multithread' => 'backup.compression_multithread',
        'job_timeout' => 'backup.job_timeout',
        'job_tries' => 'backup.job_tries',
        'job_backoff' => 'backup.job_backoff',
        'cleanup_cron' => 'backup.cleanup_cron',
        'verify_files' => 'backup.verify_files',
        'verify_files_cron' => 'backup.verify_files_cron',
        'post_backup_script' => 'backup.post_backup_script',
        'post_restore_script' => 'backup.post_restore_script',
    ];

    public function authorize(): bool
    {
        return $this->user()->can('manageSettings', BackupSchedule::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $compression = $this->input('compression');
        $maxLevel = (is_string($compression) ? CompressionType::tryFrom($compression)?->maxLevel() : null) ?? 19;

        return [
            'working_directory' => ['required', 'string', 'max:500', new SafePath(allowAbsolute: true)],
            'compression' => ['required', 'string', Rule::enum(CompressionType::class)],
            'compression_level' => ['required', 'integer', 'min:1', 'max:'.$maxLevel],
            'compression_multithread' => ['boolean'],
            'job_timeout' => ['required', 'integer', 'min:60', 'max:86400'],
            'job_tries' => ['required', 'integer', 'min:1', 'max:10'],
            'job_backoff' => ['required', 'integer', 'min:0', 'max:3600'],
            'cleanup_cron' => ['required', 'string', 'max:100', $this->cronRule()],
            'verify_files' => ['boolean'],
            'verify_files_cron' => ['required', 'string', 'max:100', $this->cronRule()],
            'post_backup_script' => ['nullable', 'string', 'max:10000'],
            'post_restore_script' => ['nullable', 'string', 'max:10000'],
        ];
    }

    /**
     * The settings to store, keyed by their AppConfig key. The hook scripts run
     * as shell on the host while the rest is a per-organization ability, so
     * they are only taken from a super admin.
     *
     * @return array<string, mixed>
     */
    public function settings(): array
    {
        $fields = self::SETTINGS;

        if (! $this->user()->can('managePostScripts', BackupSchedule::class)) {
            unset($fields['post_backup_script'], $fields['post_restore_script']);
        }

        return collect($fields)
            ->mapWithKeys(fn (string $key, string $field) => [$key => $this->value($field)])
            ->all();
    }

    private function value(string $field): mixed
    {
        return match ($field) {
            'compression_level', 'job_timeout', 'job_tries', 'job_backoff' => (int) $this->validated($field),
            'compression_multithread', 'verify_files' => $this->boolean($field),
            default => (string) $this->validated($field, ''),
        };
    }
}
