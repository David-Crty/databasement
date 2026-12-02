<?php

namespace App\Http\Requests\Web\Configuration;

use Illuminate\Foundation\Http\FormRequest;
use Silber\Bouncer\Database\Role;

/**
 * The role definitions: viewable by every member, changed by super admins.
 */
class ListRolesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', Role::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
