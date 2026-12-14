<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Enums\NotificationChannelType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateNotificationChannelRequest;
use App\Http\Requests\Web\Configuration\DeleteNotificationChannelRequest;
use App\Http\Requests\Web\Configuration\ListNotificationChannelsRequest;
use App\Http\Requests\Web\Configuration\UpdateNotificationChannelRequest;
use App\Http\Resources\Web\Configuration\NotificationChannelResource;
use App\Http\Toast;
use App\Models\NotificationChannel;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class NotificationChannelController extends Controller
{
    public function index(ListNotificationChannelsRequest $request): Response
    {
        return Inertia::render('configuration/notification', [
            'channels' => fn () => NotificationChannelResource::list(NotificationChannel::query()->orderBy('name')->get()),
            'types' => array_map(
                fn (NotificationChannelType $type) => ['value' => $type->value, 'label' => $type->label()],
                NotificationChannelType::cases(),
            ),
            'can' => [
                'manage' => $request->user()->can('manage', NotificationChannel::class),
            ],
        ]);
    }

    public function store(CreateNotificationChannelRequest $request): RedirectResponse
    {
        NotificationChannel::create([
            'name' => $request->name(),
            'type' => $request->type(),
            'config' => $request->config(),
        ]);

        Toast::success(__('Notification channel saved.'));

        return back();
    }

    public function update(UpdateNotificationChannelRequest $request, NotificationChannel $channel): RedirectResponse
    {
        $channel->update([
            'name' => $request->name(),
            'config' => $request->config(),
        ]);

        Toast::success(__('Notification channel saved.'));

        return back();
    }

    public function destroy(DeleteNotificationChannelRequest $request, NotificationChannel $channel): RedirectResponse
    {
        $channel->delete();

        Toast::success(__('Notification channel deleted.'));

        return back();
    }
}
