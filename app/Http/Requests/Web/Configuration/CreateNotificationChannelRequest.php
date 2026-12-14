<?php

namespace App\Http\Requests\Web\Configuration;

use App\Enums\NotificationChannelType;
use App\Http\Requests\Web\Configuration\Concerns\SavesNotificationChannel;
use App\Models\NotificationChannel;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateNotificationChannelRequest extends FormRequest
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
        $rawType = $this->input('type');
        $type = is_string($rawType) ? NotificationChannelType::tryFrom($rawType) : null;

        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::enum(NotificationChannelType::class)],
            'config' => ['array'],
            ...($type?->configRules() ?? []),
        ];
    }

    public function type(): NotificationChannelType
    {
        return NotificationChannelType::from((string) $this->validated('type'));
    }

    /**
     * @return array<string, mixed>
     */
    public function config(): array
    {
        return $this->buildConfig($this->type());
    }
}
