<?php

namespace App\Http\Requests\Web\DatabaseServer;

use App\Http\Requests\Web\DatabaseServer\Concerns\ReadsUnsavedConnection;
use Illuminate\Foundation\Http\FormRequest;

/**
 * List the databases the form's connection reaches, to pick from.
 */
class CreateDatabaseDiscoveryRequest extends FormRequest
{
    use ReadsUnsavedConnection;

    /**
     * Kept short so an unreachable host does not lock the form for PHP's full
     * max_execution_time.
     */
    public const int CONNECT_TIMEOUT_SECONDS = 5;

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->connectionFieldRules();
    }

    /**
     * Whether the type has databases to list: not the ones identified by
     * path, not Redis, and not a server only its agent can reach.
     */
    public function discoversDatabases(): bool
    {
        $type = $this->databaseType();

        return $type !== null && $type->discoversDatabases() && ! $this->connectionInput()->hasAgent;
    }
}
