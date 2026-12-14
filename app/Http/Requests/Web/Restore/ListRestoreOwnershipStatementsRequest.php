<?php

namespace App\Http\Requests\Web\Restore;

use App\Models\Restore;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The SQL a PostgreSQL restore runs to hand the database to an owner, shown
 * before the restore is started.
 */
class ListRestoreOwnershipStatementsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Restore::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'database' => ['required', 'string', 'max:255'],
            'owner' => ['required', 'string', 'max:255'],
            'preserves_privileges' => ['boolean'],
        ];
    }

    public function database(): string
    {
        return (string) $this->validated('database');
    }

    public function owner(): string
    {
        return trim((string) $this->validated('owner'));
    }

    public function preservesPrivileges(): bool
    {
        return $this->boolean('preserves_privileges');
    }
}
