<?php

namespace App\Http\Resources\Web;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The props of an Inertia page, shaped for that page. Not the REST API
 * contract (App\Http\Resources\*), which Scramble documents.
 *
 * A single item is never wrapped in `data`, a plain list comes from list(),
 * and a paginated collection (collection() of a paginator) keeps Laravel's
 * `{data, links, meta}`. Set per class, so the API resources keep
 * their wrapping (unlike JsonResource::withoutWrapping(), which is global).
 */
abstract class WebResource extends JsonResource
{
    /**
     * @var string|null
     */
    public static $wrap = null;

    /**
     * A plain list of items, for props that are not paginated (a resource
     * collection would wrap them in `data`).
     *
     * @param  iterable<mixed>  $items
     * @return list<array<string, mixed>>
     */
    public static function list(iterable $items): array
    {
        return array_values(static::collection(collect($items))->resolve());
    }

    /**
     * A related record that may be gone at runtime (deleted, or outside the
     * current organization's scope), whatever the relation's PHPDoc says.
     *
     * @template TRelated of Model
     *
     * @param  class-string<TRelated>  $class
     * @return TRelated|null
     */
    protected function relatedOrNull(string $relation, string $class): ?Model
    {
        $related = $this->resource instanceof Model ? $this->resource->getRelationValue($relation) : null;

        return $related instanceof $class ? $related : null;
    }
}
