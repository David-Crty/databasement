<?php

namespace App\Http\Requests\Web\Configuration\Concerns;

use App\Enums\Ability;
use Illuminate\Validation\Rule;

/**
 * A role's display name and the catalogue abilities it grants.
 */
trait SavesRole
{
    /**
     * @return array<string, mixed>
     */
    protected function roleRules(): array
    {
        return [
            'title' => ['required', 'string', 'max:100'],
            'abilities' => ['array'],
            'abilities.*' => ['string', Rule::in(Ability::names())],
        ];
    }

    public function title(): string
    {
        return (string) $this->validated('title');
    }

    /**
     * @return list<string>
     */
    public function abilities(): array
    {
        /** @var list<string> $abilities */
        $abilities = $this->validated('abilities', []);

        return array_values(array_unique($abilities));
    }
}
