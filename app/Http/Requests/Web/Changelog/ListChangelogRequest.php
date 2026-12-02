<?php

namespace App\Http\Requests\Web\Changelog;

use Illuminate\Foundation\Http\FormRequest;

class ListChangelogRequest extends FormRequest
{
    /**
     * Every signed-in member may read the changelog.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [];
    }
}
