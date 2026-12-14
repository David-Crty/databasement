<?php

namespace App\Http\Requests\Web\Volume\Concerns;

use App\Support\Formatters;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Unique;

/**
 * The fields shared by creating and updating a volume: the name, unique in
 * its organization, and the optional storage limit entered in GB.
 */
trait SavesVolume
{
    protected function uniqueName(string $organizationId, ?string $ignoreId = null): Unique
    {
        return Rule::unique('volumes', 'name')->where('organization_id', $organizationId)->ignore($ignoreId);
    }

    /**
     * @return array<string, mixed>
     */
    protected function storageLimitRules(): array
    {
        return [
            'max_storage_gb' => ['nullable', 'numeric', 'min:0.001', 'max:'.intdiv(PHP_INT_MAX, 1024 ** 3)],
            'storage_limit_notify_only' => ['boolean'],
        ];
    }

    public function name(): string
    {
        return (string) $this->validated('name');
    }

    /**
     * The submitted config with the storage limit stored under its config
     * keys, in bytes. Both keys are dropped when no limit is set: the
     * notify-only flag means nothing without one.
     *
     * @return array<string, mixed>
     */
    public function config(): array
    {
        /** @var array<string, mixed> $config */
        $config = $this->validated('config', []);
        unset($config['max_storage_bytes'], $config['max_storage_notify_only']);

        $bytes = Formatters::gbToBytes($this->validated('max_storage_gb'));

        if ($bytes === null) {
            return $config;
        }

        $config['max_storage_bytes'] = $bytes;

        if ($this->boolean('storage_limit_notify_only')) {
            $config['max_storage_notify_only'] = true;
        }

        return $config;
    }
}
