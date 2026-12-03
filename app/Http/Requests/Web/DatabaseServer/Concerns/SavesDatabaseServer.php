<?php

namespace App\Http\Requests\Web\DatabaseServer\Concerns;

use App\Enums\DatabaseType;
use App\Enums\NotificationChannelSelection;
use App\Enums\NotificationTrigger;
use App\Rules\SafeDumpFlags;
use App\Services\CurrentOrganization;
use App\Support\BackupConfiguration;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Creating and updating a database server from the form: the server, its
 * connection and SSH tunnel, its backup configurations and its notification
 * channels.
 */
trait SavesDatabaseServer
{
    use ReadsConnectionForm, ValidatesBackupConfigurations;

    /** The form fields that describe the SSH tunnel rather than the server. */
    private const array SSH_FIELDS = [
        'ssh_enabled', 'ssh_config_mode', 'ssh_config_id', 'ssh_host', 'ssh_port', 'ssh_username',
        'ssh_auth_type', 'ssh_compression', 'ssh_password', 'ssh_private_key', 'ssh_key_passphrase',
    ];

    /**
     * Normalize each backup configuration for the server's type before
     * validating it: trimmed paths, and only the selection fields its mode
     * uses.
     */
    protected function prepareForValidation(): void
    {
        $type = $this->databaseType();
        $backups = $this->input('backups');

        if ($type === null || ! is_array($backups)) {
            return;
        }

        foreach ($backups as $index => $entry) {
            if (! is_array($entry)) {
                continue;
            }

            if ($type->identifiesDatabasesByPath()) {
                $names = is_array($entry['database_names'] ?? null) ? $entry['database_names'] : [];
                $entry['database_names'] = array_values(array_filter(array_map(fn (mixed $name): string => trim((string) $name), $names)));
            }

            if ($this->backupsEnabled()) {
                BackupConfiguration::normalizeSelection($entry, $type);
            }

            $backups[$index] = $entry;
        }

        $this->merge(['backups' => $backups]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $type = $this->databaseType();
        $organizationId = app(CurrentOrganization::class)->id();

        $rules = [
            'name' => 'required|string|max:255',
            'database_type' => ['required', 'string', Rule::enum(DatabaseType::class)],
            'description' => 'nullable|string|max:1000',
            'agent_id' => ['nullable', Rule::exists('agents', 'id')->where('organization_id', $organizationId)],
            'backups_enabled' => 'boolean',
            'dump_flags' => ['nullable', 'string', 'max:500', new SafeDumpFlags($type)],
            'notification_trigger' => ['required', 'string', Rule::enum(NotificationTrigger::class)],
            'notification_channel_selection' => ['required', 'string', Rule::enum(NotificationChannelSelection::class)],
            'notification_channel_ids' => ['array', Rule::requiredIf(
                $this->input('notification_trigger') !== NotificationTrigger::None->value
                && $this->input('notification_channel_selection') === NotificationChannelSelection::Selected->value
            )],
            'notification_channel_ids.*' => ['string', 'exists:notification_channels,id'],
            'ssh_enabled' => 'boolean',
            'backups' => ['array'],
            ...$this->connectionRules()->rules($this->connectionInput()),
        ];

        if ($this->backupsEnabled() && $type !== null) {
            $rules['backups'] = 'required|array|min:1';

            foreach ((array) $this->input('backups', []) as $index => $entry) {
                $rules = [...$rules, ...$this->backupEntryRules((int) $index, is_array($entry) ? $entry : [], $type, $this->filled('agent_id'))];
            }
        }

        if ($this->boolean('ssh_enabled')) {
            $rules['ssh_config_mode'] = 'required|string|in:existing,create';
            $rules['ssh_config_id'] = ['nullable', 'string'];
            $rules = [...$rules, ...$this->sshRules()];
        }

        return $rules;
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return $this->backupsEnabled() ? [fn (Validator $validator) => $this->validateBackupEntries($validator)] : [];
    }

    /**
     * Whether the server runs scheduled backups (on unless turned off).
     */
    public function backupsEnabled(): bool
    {
        return $this->boolean('backups_enabled', true);
    }

    /**
     * The server's columns and type settings, without the backups, channels
     * and SSH fields, and with the tunnel unlinked when it is turned off.
     *
     * @return array<string, mixed>
     */
    public function serverAttributes(): array
    {
        $attributes = Arr::except($this->validated(), ['backups', 'notification_channel_ids', 'return_url', ...self::SSH_FIELDS]);

        if (! $this->boolean('ssh_enabled')) {
            $attributes['ssh_config_id'] = null;
        }

        return $attributes;
    }

    /**
     * The backup configurations as the cards hold them, normalized for the
     * server's type.
     *
     * @return array<int, array<string, mixed>>
     */
    public function backups(): array
    {
        return array_values(array_filter((array) $this->input('backups', []), is_array(...)));
    }

    /**
     * The SSH settings to save with the server, or null when it connects
     * directly. Settings for an existing configuration carry its `id`.
     *
     * @return array<string, mixed>|null
     */
    public function sshConfig(): ?array
    {
        if (! $this->boolean('ssh_enabled')) {
            return null;
        }

        return [
            'id' => $this->sshConfigToUpdate()?->id,
            'host' => $this->string('ssh_host')->toString(),
            'port' => $this->integer('ssh_port', 22),
            'username' => $this->string('ssh_username')->toString(),
            'auth_type' => $this->string('ssh_auth_type', 'password')->toString(),
            'compression' => $this->boolean('ssh_compression'),
            'password' => $this->string('ssh_password')->toString(),
            'private_key' => $this->string('ssh_private_key')->toString(),
            'key_passphrase' => $this->string('ssh_key_passphrase')->toString(),
        ];
    }

    /**
     * @return list<string>
     */
    public function notificationChannelIds(): array
    {
        if ($this->input('notification_channel_selection') !== NotificationChannelSelection::Selected->value) {
            return [];
        }

        return array_values(array_map(strval(...), (array) $this->validated('notification_channel_ids', [])));
    }

    /**
     * May the user change the SSH configuration the form points at? It may
     * be shared with other servers, so it is authorized on its own.
     */
    protected function mayUpdateSshConfig(): bool
    {
        $sshConfig = $this->boolean('ssh_enabled') ? $this->sshConfigToUpdate() : null;

        return $sshConfig === null || $this->user()->can('update', $sshConfig);
    }
}
