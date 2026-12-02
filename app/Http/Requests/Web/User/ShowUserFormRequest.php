<?php

namespace App\Http\Requests\Web\User;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The invite and edit pages.
 */
class ShowUserFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->route('user');

        return $user instanceof User
            ? $this->user()->can('update', $user)
            : $this->user()->can('create', User::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
