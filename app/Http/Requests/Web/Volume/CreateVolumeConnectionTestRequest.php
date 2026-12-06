<?php

namespace App\Http\Requests\Web\Volume;

use App\Enums\VolumeType;
use App\Models\Volume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Test a volume config before saving it. On the edit page the volume is
 * given, so a blank secret is tested with the stored one, as long as the
 * destination is unchanged.
 */
class CreateVolumeConnectionTestRequest extends FormRequest
{
    public function authorize(): bool
    {
        $volume = $this->volume();

        return $this->user()->can('viewForm', $volume ?? Volume::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $volume = $this->volume();
        $rawType = $this->input('type');
        $config = $this->input('config');
        $configRules = $volume !== null
            ? $volume->getVolumeType()->updateConfigRules(is_array($config) ? $config : [], $volume->config)
            : (is_string($rawType) ? VolumeType::tryFrom($rawType) : null)?->configRules() ?? [];

        return [
            'volume_id' => ['nullable', 'string'],
            'type' => [$volume ? 'nullable' : 'required', Rule::enum(VolumeType::class)],
            'config' => ['array'],
            ...$configRules,
        ];
    }

    /**
     * The volume being edited, resolved inside the current organization.
     */
    public function volume(): ?Volume
    {
        $id = $this->input('volume_id');

        return is_string($id) && $id !== '' ? Volume::query()->whereKey($id)->firstOrFail() : null;
    }

    /**
     * A volume to test, never saved, holding the stored secrets where the
     * form left them blank.
     */
    public function testVolume(): Volume
    {
        $volume = $this->volume();
        $type = $volume?->getVolumeType() ?? VolumeType::from((string) $this->validated('type'));
        /** @var array<string, mixed> $config */
        $config = $this->validated('config', []);

        return new Volume([
            'name' => $volume !== null ? $volume->name : 'test-volume',
            'type' => $type->value,
            'config' => $volume !== null && ! $type->changesDestination($config, $volume->config)
                ? $type->mergeSensitiveFromPersisted($config, $volume->getDecryptedConfig())
                : $config,
        ]);
    }
}
