<?php

namespace App\Http\Requests\Web\User;

use App\Http\Requests\Web\Concerns\ListsRecords;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class ListUsersRequest extends FormRequest
{
    use ListsRecords;

    public function authorize(): bool
    {
        return $this->user()->can('viewAny', User::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->listRules(),
            'role' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'in:active,pending'],
        ];
    }

    protected function sortableColumns(): array
    {
        return ['name', 'email', 'created_at'];
    }

    public function role(): string
    {
        return (string) $this->validated('role', '');
    }

    public function status(): string
    {
        return (string) $this->validated('status', '');
    }

    /**
     * @return array<string, string>
     */
    protected function filterValues(): array
    {
        return ['role' => $this->role(), 'status' => $this->status()];
    }
}
