<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\NotificationChannel;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Send a sample notification through a stored channel.
 */
class CreateNotificationChannelTestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', NotificationChannel::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    public function channel(): NotificationChannel
    {
        /** @var NotificationChannel */
        return $this->route('channel');
    }
}
