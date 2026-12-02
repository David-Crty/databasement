<?php

namespace App\Http\Requests\Web\Configuration\Concerns;

use App\Enums\NotificationChannelType;
use App\Models\NotificationChannel;

/**
 * The name and the type's config fields of a notification channel. The
 * config is stored with its sensitive fields encrypted; on an edit, a
 * sensitive field left blank keeps its stored value.
 */
trait SavesNotificationChannel
{
    public function name(): string
    {
        return (string) $this->validated('name');
    }

    /**
     * @return array<string, mixed>
     */
    protected function buildConfig(NotificationChannelType $type, ?NotificationChannel $channel = null): array
    {
        $config = collect(array_keys($type->configRules()))
            ->mapWithKeys(fn (string $key) => [substr($key, strlen('config.')) => (string) ($this->validated($key) ?? '')])
            ->all();

        return $type->encryptSensitiveFields(
            $type->mergeSensitiveFromPersisted($config, $channel?->getDecryptedConfig() ?? []),
            $channel->config ?? [],
        );
    }
}
