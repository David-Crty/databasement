<?php

namespace App\Http\Resources\Web;

/**
 * The `{value, label}` options of the kit's Select, from the `{id, name}`
 * lists the models and enums build for Mary UI (`toSelectOptions()`).
 */
class SelectOptions
{
    /**
     * @param  iterable<array{id: int|string, name: string}>  $options
     * @return list<array{value: string, label: string}>
     */
    public static function from(iterable $options): array
    {
        $converted = [];

        foreach ($options as $option) {
            $converted[] = ['value' => (string) $option['id'], 'label' => $option['name']];
        }

        return $converted;
    }
}
