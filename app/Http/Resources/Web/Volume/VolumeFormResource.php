<?php

namespace App\Http\Resources\Web\Volume;

use App\Http\Resources\Web\WebResource;
use App\Models\Volume;
use App\Support\Formatters;
use Illuminate\Http\Request;

/**
 * A volume as the edit form starts from: its config with the secrets blanked
 * (left blank, they keep their stored value), the storage limit in GB.
 *
 * @mixin Volume
 */
class VolumeFormResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $type = $this->getVolumeType();
        $config = [...$type->defaultConfig(), ...$type->maskSensitiveFields($this->getDecryptedConfig())];
        unset($config['max_storage_bytes'], $config['max_storage_notify_only']);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->type,
            'config' => $config,
            'maxStorageGb' => Formatters::bytesToGb($this->maxStorageBytes()),
            'storageLimitNotifyOnly' => $this->storageLimitIsNotifyOnly(),
            // Stored snapshots depend on the location: only the name, the
            // storage limit and the credentials stay editable.
            'locked' => $this->hasSnapshots(),
        ];
    }
}
