<?php

namespace App\Http\Resources\Web\Configuration;

use App\Http\Resources\Web\WebResource;
use App\Models\NotificationChannel;
use Illuminate\Http\Request;

/**
 * A notification channel as the list shows it and the edit dialog starts
 * from: its config with the secrets blanked, and which secrets are stored
 * (left blank, they keep their stored value).
 *
 * @mixin NotificationChannel
 */
class NotificationChannelResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $fields = array_map(fn (string $key) => substr($key, strlen('config.')), array_keys($this->type->configRules()));
        $config = $this->type->maskSensitiveFields($this->config);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->type->value,
            'typeLabel' => $this->type->label(),
            'summary' => collect($this->getConfigSummary())
                ->map(fn (string $value, string $label) => "{$label}: {$value}")
                ->join(' · '),
            'config' => collect($fields)->mapWithKeys(fn (string $field) => [$field => (string) ($config[$field] ?? '')])->all(),
            'storedSecrets' => array_values(array_filter(
                $this->type->sensitiveFields(),
                fn (string $field) => ! empty($this->config[$field]),
            )),
        ];
    }
}
