<?php

namespace App\Http\Resources\Web\Volume;

use App\Enums\VolumeType;
use App\Http\Resources\Web\WebResource;
use Illuminate\Http\Request;

/**
 * A storage type as the volume form offers it.
 *
 * @property VolumeType $resource
 */
class VolumeTypeResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'value' => $this->resource->value,
            'label' => $this->resource->label(),
            'description' => $this->resource->description(),
            'docsUrl' => 'https://david-crty.github.io/databasement/user-guide/volumes/#'.$this->resource->docsAnchor(),
            'defaults' => $this->resource->defaultConfig(),
            'credentialFields' => $this->resource->credentialFields(),
        ];
    }
}
