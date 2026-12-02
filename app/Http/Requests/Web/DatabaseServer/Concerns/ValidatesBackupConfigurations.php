<?php

namespace App\Http\Requests\Web\DatabaseServer\Concerns;

use App\Enums\DatabaseSelectionMode;
use App\Enums\DatabaseType;
use App\Enums\VolumeType;
use App\Models\Backup;
use App\Models\DatabaseServer;
use App\Models\Volume;
use App\Rules\ExcludedTableNames;
use App\Rules\SafeDatabaseName;
use App\Rules\SafeDatabasePath;
use App\Rules\SafePath;
use App\Services\CurrentOrganization;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * The backup configurations of the database server form: one entry per
 * card, validated with the rules of the server's type.
 */
trait ValidatesBackupConfigurations
{
    /**
     * @param  array<string, mixed>  $entry
     * @return array<string, mixed>
     */
    protected function backupEntryRules(int $index, array $entry, DatabaseType $serverType, bool $isAgent): array
    {
        $prefix = "backups.{$index}.";

        $rules = [
            $prefix.'id' => ['nullable', 'string'],
            $prefix.'volume_ids' => ['required', 'array', 'min:1'],
            $prefix.'volume_ids.*' => [
                'required',
                Rule::exists('volumes', 'id')->where('organization_id', app(CurrentOrganization::class)->id()),
                function (string $attribute, mixed $value, \Closure $fail) use ($isAgent): void {
                    if ($isAgent && Volume::whereKey($value)->where('type', VolumeType::LOCAL->value)->exists()) {
                        $fail(__('Local volumes cannot be used with remote agents.'));
                    }
                },
            ],
            $prefix.'path' => ['nullable', 'string', 'max:255', new SafePath],
            $prefix.'backup_schedule_id' => 'required|exists:backup_schedules,id',
            $prefix.'retention_policy' => 'required|string|in:'.implode(',', Backup::RETENTION_POLICIES),
            $prefix.'exclude_tables' => 'boolean',
        ];

        $retentionPolicy = $entry['retention_policy'] ?? Backup::RETENTION_DAYS;

        if ($retentionPolicy === Backup::RETENTION_DAYS) {
            $rules[$prefix.'retention_days'] = 'required|integer|min:1|max:365';
        } elseif ($retentionPolicy === Backup::RETENTION_GFS) {
            $rules[$prefix.'gfs_keep_daily'] = 'nullable|integer|min:0|max:90';
            $rules[$prefix.'gfs_keep_weekly'] = 'nullable|integer|min:0|max:52';
            $rules[$prefix.'gfs_keep_monthly'] = 'nullable|integer|min:0|max:24';
        }

        // Path-based types (SQLite, Firebird) store file paths in
        // `database_names`; require at least one.
        if ($serverType->identifiesDatabasesByPath()) {
            $rules[$prefix.'database_names'] = 'required|array|min:1';
            $rules[$prefix.'database_names.*'] = [
                'required', 'string', 'max:1000',
                new SafeDatabasePath(allowBackslashes: $serverType === DatabaseType::FIREBIRD),
            ];
        }

        if ($serverType->discoversDatabases()) {
            $rules[$prefix.'database_selection_mode'] = [
                'required',
                'string',
                Rule::in(array_map(fn (DatabaseSelectionMode $m) => $m->value, DatabaseSelectionMode::cases())),
            ];
            $rules[$prefix.'database_names'] = 'nullable|array';
            $rules[$prefix.'database_names.*'] = ['string', 'max:255', new SafeDatabaseName];
            $rules[$prefix.'database_include_pattern'] = 'nullable|string|max:500';

            $mode = $entry['database_selection_mode'] ?? null;

            if ($mode === DatabaseSelectionMode::Selected->value) {
                $rules[$prefix.'database_names'] = 'required|array|min:1';
            }

            if ($mode === DatabaseSelectionMode::Pattern->value) {
                $rules[$prefix.'database_include_pattern'] = 'required|string|max:500';
            }
        }

        if ($serverType->supportsExcludedTables() && ! empty($entry['exclude_tables'])) {
            $rules[$prefix.'excluded_tables'] = ['required', 'string', new ExcludedTableNames];
        }

        return $rules;
    }

    /**
     * The checks across fields of each entry: a valid pattern, and at least
     * one GFS tier.
     */
    protected function validateBackupEntries(Validator $validator): void
    {
        foreach ((array) $this->input('backups', []) as $index => $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $pattern = $entry['database_include_pattern'] ?? '';

            if (($entry['database_selection_mode'] ?? null) === DatabaseSelectionMode::Pattern->value
                && is_string($pattern) && $pattern !== ''
                && ! DatabaseServer::isValidDatabasePattern($pattern)
            ) {
                $validator->errors()->add("backups.{$index}.database_include_pattern", __('The pattern is not a valid regular expression.'));
            }

            if (($entry['retention_policy'] ?? null) === Backup::RETENTION_GFS
                && empty($entry['gfs_keep_daily'])
                && empty($entry['gfs_keep_weekly'])
                && empty($entry['gfs_keep_monthly'])
            ) {
                $validator->errors()->add("backups.{$index}.gfs_keep_daily", __('At least one retention tier must be configured.'));
            }
        }
    }
}
