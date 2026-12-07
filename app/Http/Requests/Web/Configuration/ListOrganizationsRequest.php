<?php

namespace App\Http\Requests\Web\Configuration;

use App\Models\Organization;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The organizations screen, viewable by every member (the list is scoped),
 * and the servers-across-organizations dialog of super admins, which pages
 * and searches through `server_search` and `page`.
 */
class ListOrganizationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', Organization::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'server_search' => ['nullable', 'string', 'max:255'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function serverSearch(): string
    {
        return (string) $this->validated('server_search', '');
    }
}
