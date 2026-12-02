<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateNotificationChannelTestRequest;
use App\Http\Toast;
use App\Models\NotificationChannel;
use App\Services\NotificationService;
use GuzzleHttp\Exception\RequestException as GuzzleRequestException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;

class NotificationChannelTestController extends Controller
{
    /**
     * A failure never shows its message, which may hold the channel's secret
     * URL or a provider's response: only the HTTP status, when there is one.
     */
    public function store(CreateNotificationChannelTestRequest $request, NotificationChannel $channel, NotificationService $notifications): RedirectResponse
    {
        try {
            $notifications->sendTestNotification($channel);
        } catch (\Throwable $e) {
            Log::warning('Test notification failed', ['channel_id' => $channel->id, 'error' => $e->getMessage()]);

            $status = match (true) {
                $e instanceof RequestException => $e->response->status(),
                $e instanceof GuzzleRequestException => $e->getResponse()?->getStatusCode(),
                default => null,
            };

            Toast::error(
                $status !== null
                    ? __('Failed to send test notification: :message', ['message' => "HTTP {$status}"])
                    : __('Failed to send test notification.'),
                __('Check the Databasement logs for the full error.'),
            );

            return back();
        }

        Toast::success(__('Test notification sent to: :channel', ['channel' => $channel->name]));

        return back();
    }
}
