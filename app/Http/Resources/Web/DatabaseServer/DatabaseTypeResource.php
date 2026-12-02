<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\DatabaseType;
use App\Http\Resources\Web\WebResource;
use App\Support\DatabaseConnection\ConnectionRules;
use Illuminate\Http\Request;

/**
 * A database type as the server form offers it, with what the form needs to
 * know about it.
 *
 * @property DatabaseType $resource
 */
class DatabaseTypeResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $type = $this->resource;
        $rules = ConnectionRules::for($type);

        return [
            'value' => $type->value,
            'label' => $type->label(),
            'defaultPort' => $type->defaultPort(),
            'defaults' => collect($rules->defaults())
                ->map(fn (string $value, string $field) => ['field' => $field, 'value' => $value])
                ->values()
                ->all(),
            'optionalCredentials' => $rules->optionalCredentials(),
            'identifiesDatabasesByPath' => $type->identifiesDatabasesByPath(),
            'discoversDatabases' => $type->discoversDatabases(),
            'supportsExcludedTables' => $type->supportsExcludedTables(),
            'supportsDumpFlags' => $type !== DatabaseType::SQLITE,
        ];
    }
}
