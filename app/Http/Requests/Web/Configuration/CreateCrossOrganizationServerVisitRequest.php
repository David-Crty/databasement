<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\DatabaseServer;
use App\Models\Scopes\OrganizationScope;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Open a server of any organization from the servers-across-organizations
 * dialog, which only super admins have.
 */
class CreateCrossOrganizationServerVisitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAcrossOrganizations', DatabaseServer::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }

    /**
     * The server, looked up across organizations (the route binding is
     * scoped to the current one).
     */
    public function databaseServer(): DatabaseServer
    {
        return DatabaseServer::withoutGlobalScope(OrganizationScope::class)
            ->with('organization')
            ->findOrFail((string) $this->route('server'));
    }
}
