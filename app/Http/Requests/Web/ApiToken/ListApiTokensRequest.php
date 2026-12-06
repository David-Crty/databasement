<?php

namespace App\Http\Requests\Web\ApiToken;

use Illuminate\Foundation\Http\FormRequest;

class ListApiTokensRequest extends FormRequest
{
    /**
     * Every member manages their own API tokens.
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
