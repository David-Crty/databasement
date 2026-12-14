<?php

use App\Enums\Ability;
use App\Enums\NotificationChannelType;
use App\Models\NotificationChannel;
use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Inertia\Testing\AssertableInertia as Assert;

function notificationManager(): User
{
    return User::factory()->withAbilities([Ability::ManageNotifications->value])->create();
}

describe('index', function () {
    test('manage-notifications lists the channels, without their secrets', function () {
        NotificationChannel::factory()->email()->create(['name' => 'Admin Email', 'config' => ['to' => 'admin@example.com']]);
        NotificationChannel::factory()->slack()->create([
            'name' => 'Slack Alerts',
            'config' => ['webhook_url' => Crypt::encryptString('https://hooks.slack.com/services/secret')],
        ]);

        $response = $this->actingAs(notificationManager())
            ->get(route('configuration.notification'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('configuration/notification')
                ->where('can.manage', true)
                ->where('channels.0', [
                    'id' => NotificationChannel::where('name', 'Admin Email')->value('id'),
                    'name' => 'Admin Email',
                    'type' => 'email',
                    'typeLabel' => 'Email',
                    'summary' => 'To: admin@example.com',
                    'config' => ['to' => 'admin@example.com'],
                    'storedSecrets' => [],
                ])
                ->where('channels.1.config', ['webhook_url' => ''])
                ->where('channels.1.storedSecrets', ['webhook_url'])
                ->has('types', count(NotificationChannelType::cases()))
                ->where('types.3', ['value' => 'discord_webhook', 'label' => 'Discord (Webhook)'])
            );

        exportPageFixture($response);
    });

    test('without manage-notifications, the channels are read-only', function () {
        $response = $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageNotifications->value)->create())
            ->get(route('configuration.notification'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('can.manage', false)->where('channels', []));

        exportPageFixture($response, 'read-only');
    });
});

describe('store', function () {
    test('manage-notifications creates a channel', function () {
        $this->actingAs(notificationManager())
            ->post(route('notification-channels.store'), ['name' => 'Team Alerts', 'type' => 'email', 'config' => ['to' => 'alice@example.com, bob@example.com']])
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Notification channel saved.');

        $channel = NotificationChannel::where('name', 'Team Alerts')->firstOrFail();
        expect($channel->type)->toBe(NotificationChannelType::Email)
            ->and(NotificationChannelType::Email->routeValue($channel->config))->toBe(['alice@example.com', 'bob@example.com']);
    });

    test('without manage-notifications, creating a channel is forbidden', function () {
        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageNotifications->value)->create())
            ->post(route('notification-channels.store'), ['name' => 'X', 'type' => 'email', 'config' => ['to' => 'x@example.com']])
            ->assertForbidden();
    });

    test('each type stores its fields, the secrets encrypted', function (string $type, array $config, array $secrets) {
        $this->actingAs(notificationManager())
            ->post(route('notification-channels.store'), ['name' => 'Test Channel', 'type' => $type, 'config' => $config])
            ->assertSessionHasNoErrors();

        $channel = NotificationChannel::where('name', 'Test Channel')->firstOrFail();

        expect($channel->type->value)->toBe($type)
            ->and($channel->getDecryptedConfig())->toMatchArray($config);

        foreach ($secrets as $field) {
            expect($channel->config[$field])->not->toBe($config[$field]);
        }
    })->with([
        'slack' => ['slack', ['webhook_url' => 'https://hooks.slack.com/services/test'], ['webhook_url']],
        'discord' => ['discord', ['token' => 'bot-token', 'channel_id' => '123456'], ['token']],
        'discord_webhook' => ['discord_webhook', ['url' => 'https://discord.com/api/webhooks/123/abc'], ['url']],
        'telegram' => ['telegram', ['bot_token' => 'bot-token', 'chat_id' => '-123456', 'topic_id' => '42'], ['bot_token']],
        'pushover' => ['pushover', ['token' => 'app-token', 'user_key' => 'user-key'], ['token', 'user_key']],
        'gotify' => ['gotify', ['url' => 'https://gotify.example.com', 'token' => 'app-token'], ['token']],
        'pushplus' => ['pushplus', ['token' => 'pushplus-token', 'channel' => 'app', 'topic' => ''], ['token']],
        'webhook' => ['webhook', ['url' => 'https://webhook.example.com/notify', 'secret' => ''], []],
    ]);

    test('a new channel needs its secrets', function () {
        $this->actingAs(notificationManager())
            ->post(route('notification-channels.store'), ['name' => 'Bot', 'type' => 'discord', 'config' => ['channel_id' => '1']])
            ->assertSessionHasErrors('config.token');
    });

    test('a webhook channel cannot point at the instance metadata endpoint', function () {
        // The app fetches this URL server-side on every notification, so a
        // link-local target would hand back cloud instance credentials.
        $this->actingAs(notificationManager())
            ->post(route('notification-channels.store'), ['name' => 'ssrf', 'type' => 'webhook', 'config' => ['url' => 'http://169.254.169.254/latest/meta-data/']])
            ->assertSessionHasErrors('config.url');

        $this->assertDatabaseMissing('notification_channels', ['name' => 'ssrf']);
    });

    test('a webhook channel may still point at a private network host', function () {
        // Self-hosted notification sinks on a LAN are a supported setup.
        $this->actingAs(notificationManager())
            ->post(route('notification-channels.store'), ['name' => 'internal hook', 'type' => 'webhook', 'config' => ['url' => 'http://192.168.1.50:8080/notify']])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('notification_channels', ['name' => 'internal hook']);
    });
});

describe('update', function () {
    test('manage-notifications edits a channel, a blank secret keeping its stored value', function () {
        $channel = NotificationChannel::factory()->slack()->create([
            'name' => 'Slack Alerts',
            'config' => ['webhook_url' => Crypt::encryptString('https://hooks.slack.com/original')],
        ]);

        $this->actingAs(notificationManager())
            ->put(route('notification-channels.update', $channel), ['name' => 'Updated Slack', 'config' => ['webhook_url' => '']])
            ->assertSessionHasNoErrors()
            ->assertInertiaFlash('toast.type', 'success');

        $channel->refresh();
        expect($channel->name)->toBe('Updated Slack')
            ->and($channel->getDecryptedConfig()['webhook_url'])->toBe('https://hooks.slack.com/original');
    });

    test('the type of a channel never changes', function () {
        $channel = NotificationChannel::factory()->email()->create(['config' => ['to' => 'old@example.com']]);

        $this->actingAs(notificationManager())
            ->put(route('notification-channels.update', $channel), ['name' => 'Renamed', 'type' => 'slack', 'config' => ['to' => 'new@example.com']])
            ->assertSessionHasNoErrors();

        expect($channel->fresh()->type)->toBe(NotificationChannelType::Email)
            ->and($channel->fresh()->config['to'])->toBe('new@example.com');
    });

    test('without manage-notifications, editing a channel is forbidden', function () {
        $channel = NotificationChannel::factory()->email()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageNotifications->value)->create())
            ->put(route('notification-channels.update', $channel), ['name' => 'X', 'config' => ['to' => 'x@example.com']])
            ->assertForbidden();
    });
});

describe('destroy', function () {
    test('manage-notifications deletes a channel', function () {
        $channel = NotificationChannel::factory()->email()->create();

        $this->actingAs(notificationManager())
            ->delete(route('notification-channels.destroy', $channel))
            ->assertRedirect()
            ->assertInertiaFlash('toast.message', 'Notification channel deleted.');

        $this->assertDatabaseMissing('notification_channels', ['id' => $channel->id]);
    });

    test('without manage-notifications, deleting a channel is forbidden', function () {
        $channel = NotificationChannel::factory()->email()->create();

        $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageNotifications->value)->create())
            ->delete(route('notification-channels.destroy', $channel))
            ->assertForbidden();

        $this->assertDatabaseHas('notification_channels', ['id' => $channel->id]);
    });
});
