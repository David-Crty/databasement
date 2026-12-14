<?php

namespace App\Http\Requests\Web\Volume;

use App\Enums\VolumeType;
use App\Http\Requests\Web\Volume\Concerns\SavesVolume;
use App\Models\Volume;
use App\Services\CurrentOrganization;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateVolumeRequest extends FormRequest
{
    use SavesVolume;

    public function authorize(): bool
    {
        return $this->user()->can('create', Volume::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $rawType = $this->input('type');
        $type = is_string($rawType) ? VolumeType::tryFrom($rawType) : null;

        return [
            'name' => ['required', 'string', 'max:255', $this->uniqueName(app(CurrentOrganization::class)->id())],
            'type' => ['required', Rule::enum(VolumeType::class)],
            'config' => ['array'],
            ...($type?->configRules() ?? []),
            ...$this->storageLimitRules(),
        ];
    }

    public function type(): VolumeType
    {
        return VolumeType::from((string) $this->validated('type'));
    }
}
