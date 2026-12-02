<?php

namespace App\Http\Requests\Web\Configuration;

use App\Http\Requests\Web\Configuration\Concerns\SavesNotificationChannel;
use App\Models\NotificationChannel;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The type of a channel never changes: its fields are those of the stored type.
 */
class UpdateNotificationChannelRequest extends FormRequest
{
    use SavesNotificationChannel;

    public function authorize(): bool
    {
        return $this->user()->can('manage', NotificationChannel::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $channel = $this->channel();

        return [
            'name' => ['required', 'string', 'max:255'],
            'config' => ['array'],
            ...$channel->type->relaxStoredSensitiveRules($channel->type->configRules(), $channel->config),
        ];
    }

    public function channel(): NotificationChannel
    {
        /** @var NotificationChannel */
        return $this->route('channel');
    }

    /**
     * @return array<string, mixed>
     */
    public function config(): array
    {
        return $this->buildConfig($this->channel()->type, $this->channel());
    }
}
