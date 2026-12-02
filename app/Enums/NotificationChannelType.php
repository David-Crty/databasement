<?php

namespace App\Enums;

use App\Enums\Concerns\HasSelectOptions;
use App\Enums\Concerns\HasSensitiveConfigFields;
use App\Rules\CommaSeparatedEmails;
use App\Rules\SafeEndpointUrl;

enum NotificationChannelType: string
{
    use HasSelectOptions, HasSensitiveConfigFields;

    case Email = 'email';
    case Slack = 'slack';
    case Discord = 'discord';
    case DiscordWebhook = 'discord_webhook';
    case Telegram = 'telegram';
    case Pushover = 'pushover';
    case Gotify = 'gotify';
    case PushPlus = 'pushplus';
    case Webhook = 'webhook';

    public function label(): string
    {
        return match ($this) {
            self::Email => 'Email',
            self::Slack => 'Slack',
            self::Discord => 'Discord (Bot)',
            self::DiscordWebhook => 'Discord (Webhook)',
            self::Telegram => 'Telegram',
            self::Pushover => 'Pushover',
            self::Gotify => 'Gotify',
            self::PushPlus => 'PushPlus',
            self::Webhook => 'Webhook',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::Email => 'o-envelope',
            self::Slack => 'o-chat-bubble-left-right',
            self::Discord, self::DiscordWebhook => 'o-chat-bubble-oval-left',
            self::Telegram => 'o-paper-airplane',
            self::Pushover => 'o-device-phone-mobile',
            self::Gotify => 'o-bell',
            self::PushPlus => 'o-bell-alert',
            self::Webhook => 'o-globe-alt',
        };
    }

    /**
     * Fields that should be encrypted when storing in the database.
     *
     * @return string[]
     */
    public function sensitiveFields(): array
    {
        return match ($this) {
            self::Email => [],
            self::Slack => ['webhook_url'],
            self::Discord => ['token'],
            self::DiscordWebhook => ['url'],
            self::Telegram => ['bot_token'],
            self::Pushover => ['token', 'user_key'],
            self::Gotify => ['token'],
            self::PushPlus => ['token'],
            self::Webhook => ['secret'],
        };
    }

    /**
     * Validation rules of this type's config fields, keyed `config.<field>`.
     * The keys are the fields a channel of this type stores. A sensitive
     * field is required here; editing a channel that already stores it
     * relaxes it (see self::relaxStoredSensitiveRules()).
     *
     * @return array<string, list<mixed>>
     */
    public function configRules(): array
    {
        $url = ['string', 'url', 'max:500', new SafeEndpointUrl];
        $secret = ['required', 'string', 'max:500'];

        $rules = match ($this) {
            self::Email => ['to' => ['required', 'string', 'max:1000', new CommaSeparatedEmails]],
            self::Slack => ['webhook_url' => ['required', ...$url]],
            self::Discord => ['token' => $secret, 'channel_id' => ['required', 'string', 'max:100']],
            self::DiscordWebhook => ['url' => ['required', ...$url]],
            self::Telegram => [
                'bot_token' => $secret,
                'chat_id' => ['required', 'string', 'max:100'],
                'topic_id' => ['nullable', 'integer', 'min:1'],
            ],
            self::Pushover => ['token' => $secret, 'user_key' => $secret],
            self::Gotify => ['url' => ['required', ...$url], 'token' => $secret],
            self::PushPlus => [
                'token' => $secret,
                'channel' => ['nullable', 'string', 'alpha_dash', 'max:50'],
                'topic' => ['nullable', 'string', 'max:100'],
            ],
            self::Webhook => ['url' => ['required', ...$url], 'secret' => ['nullable', 'string', 'max:500']],
        };

        return collect($rules)->mapWithKeys(fn (array $fieldRules, string $field) => ["config.{$field}" => $fieldRules])->all();
    }

    /**
     * Make the sensitive fields a channel already stores optional: left blank,
     * they keep their stored value.
     *
     * @param  array<string, list<mixed>>  $rules  As configRules() returns them
     * @param  array<string, mixed>  $storedConfig
     * @return array<string, list<mixed>>
     */
    public function relaxStoredSensitiveRules(array $rules, array $storedConfig): array
    {
        foreach ($this->sensitiveFields() as $field) {
            $key = "config.{$field}";

            if (isset($rules[$key]) && ! empty($storedConfig[$field])) {
                $rules[$key] = array_map(fn ($rule) => $rule === 'required' ? 'nullable' : $rule, $rules[$key]);
            }
        }

        return $rules;
    }

    /**
     * Get the Laravel notification route key for this channel type.
     */
    public function routeKey(): string
    {
        return match ($this) {
            self::Email => 'mail',
            default => $this->value,
        };
    }

    /**
     * Get the route value from decrypted config for notification dispatch.
     *
     * @param  array<string, mixed>  $config
     * @return string|list<string>|null
     */
    public function routeValue(array $config): string|array|null
    {
        return match ($this) {
            self::Email => CommaSeparatedEmails::parse($config['to'] ?? null),
            self::Slack => $config['webhook_url'] ?? null,
            self::Discord => $config['channel_id'] ?? null,
            self::DiscordWebhook, self::Gotify, self::Webhook => $config['url'] ?? null,
            self::Telegram => $config['chat_id'] ?? null,
            self::Pushover => $config['user_key'] ?? null,
            self::PushPlus => $config['token'] ?? null,
        };
    }

    /**
     * Get a summary of the configuration for display in lists/tables.
     * Sensitive fields are excluded.
     *
     * @param  array<string, mixed>  $config
     * @return array<string, string>
     */
    public function configSummary(array $config): array
    {
        return match ($this) {
            self::Email => array_filter(['To' => $config['to'] ?? '']),
            self::Slack => ['Type' => 'Webhook'],
            self::Discord => array_filter(['Channel ID' => $config['channel_id'] ?? '']),
            self::DiscordWebhook => ['Type' => 'Webhook'],
            self::Telegram => array_filter(['Chat ID' => $config['chat_id'] ?? '', 'Topic ID' => $config['topic_id'] ?? '']),
            self::Pushover => ['Type' => 'Push'],
            self::Gotify => array_filter(['URL' => $config['url'] ?? '']),
            self::PushPlus => ['Channel' => ($config['channel'] ?? '') ?: 'wechat'] + array_filter(['Topic' => $config['topic'] ?? '']),
            self::Webhook => array_filter(['URL' => $config['url'] ?? '']),
        };
    }
}
