<?php

use App\Enums\Ability;
use App\Models\NotificationChannel;
use App\Models\User;
use App\Notifications\BackupFailedNotification;
use App\Services\NotificationService;
use GuzzleHttp\Exception\ClientException;
use GuzzleHttp\Psr7\Request as Psr7Request;
use GuzzleHttp\Psr7\Response as Psr7Response;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Notification as NotificationFacade;

test('manage-notifications sends a test notification through a channel', function () {
    $channel = NotificationChannel::factory()->email()->create(['name' => 'Test Email', 'config' => ['to' => 'admin@example.com']]);

    $this->actingAs(User::factory()->withAbilities([Ability::ManageNotifications->value])->create())
        ->post(route('notification-channel-tests.store', $channel))
        ->assertRedirect()
        ->assertInertiaFlash('toast.message', 'Test notification sent to: Test Email');

    NotificationFacade::assertSentTimes(BackupFailedNotification::class, 1);
});

test('without manage-notifications, sending a test is forbidden', function () {
    $channel = NotificationChannel::factory()->email()->create();

    $this->actingAs(User::factory()->withAllAbilitiesExcept(Ability::ManageNotifications->value)->create())
        ->post(route('notification-channel-tests.store', $channel))
        ->assertForbidden();

    NotificationFacade::assertNothingSent();
});

test('a failure never shows the error message, only the HTTP status when there is one', function (Closure $exception, string $expected) {
    $channel = NotificationChannel::factory()->create();
    $this->mock(NotificationService::class)->shouldReceive('sendTestNotification')->andThrow($exception());

    $this->actingAs(User::factory()->withAbilities([Ability::ManageNotifications->value])->create())
        ->post(route('notification-channel-tests.store', $channel))
        ->assertRedirect()
        ->assertInertiaFlash('toast', [
            'type' => 'error',
            'message' => $expected,
            'description' => 'Check the Databasement logs for the full error.',
        ]);
})->with([
    'laravel http client' => [
        fn () => new RequestException(new Response(new Psr7Response(500, [], '{"AccessKeyId":"ASIAEXAMPLE"}'))),
        'Failed to send test notification: HTTP 500',
    ],
    'guzzle client' => [
        fn () => new ClientException('Client error: `POST https://hooks.slack.com/services/T/B/secret`', new Psr7Request('POST', 'https://hooks.slack.com/services/T/B/secret'), new Psr7Response(404)),
        'Failed to send test notification: HTTP 404',
    ],
    'no response' => [
        fn () => new RuntimeException('cURL error 6 for https://discord.com/api/webhooks/1/secret'),
        'Failed to send test notification.',
    ],
]);
