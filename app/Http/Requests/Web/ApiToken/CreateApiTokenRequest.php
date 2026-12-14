<?php

namespace App\Http\Requests\Web\ApiToken;

use App\Enums\Ability;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * A token either follows its user's permissions (`*`) or is scoped to
 * abilities the user holds, so a token never carries more than its user.
 */
class CreateApiTokenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'full_access' => ['required', 'boolean'],
            'abilities' => ['array'],
            'abilities.*' => [Rule::in(Ability::heldBy($this->user()))],
        ];
    }

    public function name(): string
    {
        return (string) $this->validated('name');
    }

    /**
     * @return list<string>
     */
    public function abilities(): array
    {
        if ($this->boolean('full_access')) {
            return ['*'];
        }

        /** @var list<string> $abilities */
        $abilities = array_values($this->validated('abilities', []));

        return $abilities;
    }
}
