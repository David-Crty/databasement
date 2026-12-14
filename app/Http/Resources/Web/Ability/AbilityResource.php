<?php

namespace App\Http\Resources\Web\Ability;

use App\Enums\Ability;
use App\Http\Resources\Web\WebResource;
use Illuminate\Http\Request;

/**
 * A catalogue ability as a toggle shows it.
 *
 * @property Ability $resource
 */
class AbilityResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'value' => $this->resource->value,
            'label' => $this->resource->label(),
            'description' => $this->resource->description(),
        ];
    }

    /**
     * The toggle grid: abilities grouped as Ability::grouped() orders them,
     * keeping only those in $allowed when given. Empty groups are dropped.
     *
     * @param  list<string>|null  $allowed
     * @return list<array{label: string, abilities: list<array<string, mixed>>}>
     */
    public static function groups(?array $allowed = null): array
    {
        $groups = [];

        foreach (Ability::grouped() as $label => $abilities) {
            $kept = array_values(array_filter(
                $abilities,
                fn (Ability $ability) => $allowed === null || in_array($ability->value, $allowed, true),
            ));

            if ($kept !== []) {
                $groups[] = ['label' => $label, 'abilities' => self::list($kept)];
            }
        }

        return $groups;
    }

    /**
     * Badges for a list of ability names, in catalogue order so which ones
     * fall under "more" is stable everywhere. Unknown names show verbatim.
     *
     * @param  iterable<mixed>  $names
     * @return list<array{value: string, label: string}>
     */
    public static function badges(iterable $names): array
    {
        $order = array_flip(Ability::names());

        return array_values(collect($names)
            ->map(fn ($name) => (string) $name)
            ->sortBy(fn (string $name) => $order[$name] ?? PHP_INT_MAX)
            ->map(fn (string $name) => ['value' => $name, 'label' => Ability::tryFrom($name)?->label() ?? $name])
            ->all());
    }
}
