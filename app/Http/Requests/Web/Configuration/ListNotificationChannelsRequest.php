<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\NotificationChannel;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The notification channels: viewable by every member, read-only without
 * manage-notifications.
 */
class ListNotificationChannelsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', NotificationChannel::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
