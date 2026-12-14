<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\VolumeType;
use App\Models\Agent;
use App\Models\BackupSchedule;
use App\Models\DatabaseServerSshConfig;
use App\Models\NotificationChannel;
use App\Models\Volume;
use App\Support\Formatters;

/**
 * What the database server form offers to pick from. Each list is its own
 * prop, so "refresh volumes" reloads only that one.
 */
class DatabaseServerFormOptions
{
    /**
     * @return array<int, array{value: string, label: string, status: string, lastHeartbeat: string|null}>
     */
    public static function agents(): array
    {
        return Agent::query()->orderBy('name')->get()
            ->map(fn (Agent $agent) => [
                'value' => $agent->id,
                'label' => $agent->name,
                'status' => $agent->connectionStatus(),
                'lastHeartbeat' => $agent->last_heartbeat_at?->diffForHumans(),
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<int, array{value: string, label: string, name: string, local: bool}>
     */
    public static function volumes(): array
    {
        return Volume::query()->orderBy('name')->get()
            ->map(fn (Volume $volume) => [
                'value' => $volume->id,
                'label' => "{$volume->name} ({$volume->type})",
                'name' => $volume->name,
                'local' => $volume->getVolumeType() === VolumeType::LOCAL,
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<int, array{value: string, label: string, summary: string}>
     */
    public static function schedules(): array
    {
        return BackupSchedule::query()->orderBy('name')->get()
            ->map(fn (BackupSchedule $schedule) => [
                'value' => $schedule->id,
                'label' => $schedule->displayLabel(),
                'summary' => Formatters::cronTranslation($schedule->expression).' ('.$schedule->name.')',
            ])
            ->values()
            ->all();
    }

    /**
     * The saved SSH configurations, without their secrets.
     *
     * @return array<int, array{value: string, label: string, host: string, port: string, username: string, authType: string, compression: bool}>
     */
    public static function sshConfigs(): array
    {
        return DatabaseServerSshConfig::query()->orderBy('host')->get()
            ->map(fn (DatabaseServerSshConfig $config) => [
                'value' => $config->id,
                'label' => $config->getDisplayName(),
                'host' => $config->host,
                'port' => (string) $config->port,
                'username' => $config->username,
                'authType' => $config->auth_type,
                'compression' => $config->compression,
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<int, array{value: string, label: string, type: string, typeLabel: string}>
     */
    public static function notificationChannels(): array
    {
        return NotificationChannel::query()->orderBy('name')->get()
            ->map(fn (NotificationChannel $channel) => [
                'value' => $channel->id,
                'label' => $channel->name,
                'type' => $channel->type->value,
                'typeLabel' => $channel->type->label(),
            ])
            ->values()
            ->all();
    }

    /**
     * Today's value of each placeholder a backup's subfolder path may hold,
     * for the live preview.
     *
     * @return array<string, string>
     */
    public static function datePlaceholders(): array
    {
        return collect(['{year}', '{month}', '{day}'])
            ->mapWithKeys(fn (string $placeholder) => [$placeholder => Formatters::resolveDatePlaceholders($placeholder)])
            ->all();
    }
}
