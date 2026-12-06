<?php

namespace App\Http\Requests\Web\Volume;

use App\Http\Requests\Web\Volume\Concerns\SavesVolume;
use App\Models\Volume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Arr;

class UpdateVolumeRequest extends FormRequest
{
    use SavesVolume;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->volume());
    }

    /**
     * A sensitive field left blank keeps its stored value while the
     * destination is unchanged. Once snapshots are stored on the volume, only
     * the name, the storage limit and the credentials can change
     * (UpdateVolumeAction keeps the rest).
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $volume = $this->volume();
        $type = $volume->getVolumeType();

        if ($volume->hasSnapshots()) {
            $configRules = Arr::only(
                $type->makeRulesOptionalForSensitiveFields($type->configRules()),
                array_map(fn (string $field): string => "config.{$field}", $type->credentialFields()),
            );
        } else {
            $config = $this->input('config');
            $configRules = $type->updateConfigRules(is_array($config) ? $config : [], $volume->config);
        }

        return [
            'name' => ['required', 'string', 'max:255', $this->uniqueName($volume->organization_id, $volume->id)],
            'config' => ['array'],
            ...$configRules,
            ...$this->storageLimitRules(),
        ];
    }

    public function volume(): Volume
    {
        /** @var Volume */
        return $this->route('volume');
    }
}
