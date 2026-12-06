<?php

namespace App\Queries;

use App\Models\Snapshot;
use App\Models\SnapshotFile;
use App\Models\Volume;
use App\Support\Formatters;
use Illuminate\Database\Eloquent\Builder;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\AllowedSort;
use Spatie\QueryBuilder\QueryBuilder;

class VolumeQuery
{
    private const ALLOWED_SORT_COLUMNS = [
        'name',
        'type',
        'created_at',
    ];

    /**
     * @return QueryBuilder<Volume>
     */
    public static function make(): QueryBuilder
    {
        return QueryBuilder::for(Volume::class)
            ->allowedFilters(
                AllowedFilter::partial('name'),
                AllowedFilter::exact('type'),
                AllowedFilter::callback('search', self::applySearch(...)),
            )
            ->allowedSorts(
                AllowedSort::field('name'),
                AllowedSort::field('type'),
                AllowedSort::field('created_at'),
            )
            ->defaultSort('-created_at');
    }

    /**
     * The volumes index: search, sort and each volume's used storage and the
     * number of snapshots that would be deleted with it.
     *
     * @return Builder<Volume>
     */
    public static function buildFromParams(
        ?string $search = null,
        string $sortColumn = 'created_at',
        string $sortDirection = 'desc'
    ): Builder {
        $sortColumn = Formatters::sortColumn($sortColumn, self::ALLOWED_SORT_COLUMNS);

        return Volume::query()
            // Eager-load each volume's used storage. The archive size lives on
            // the snapshot, so each surviving copy is joined back to it.
            ->withSum(['snapshotFiles as used_storage_bytes' => function (Builder $query): void {
                /** @var Builder<SnapshotFile> $query */
                $query->completed()
                    ->fileExists()
                    ->join('snapshots', 'snapshot_files.snapshot_id', '=', 'snapshots.id');
            }], 'snapshots.file_size')
            ->withCount(['snapshotFiles' => function (Builder $query): void {
                /** @var Builder<SnapshotFile> $query */
                $query->completed();
            }])
            // Snapshots whose only copy lives on the volume: deleting the
            // volume deletes them, snapshots with another copy survive.
            ->addSelect(['exclusive_snapshots_count' => Snapshot::query()
                ->selectRaw('count(*)')
                ->whereHas('files', fn (Builder $files) => $files->whereColumn('snapshot_files.volume_id', 'volumes.id'))
                ->whereDoesntHave('files', fn (Builder $files) => $files->whereColumn('snapshot_files.volume_id', '!=', 'volumes.id')),
            ])
            ->when($search, function (Builder $query) use ($search) {
                self::applySearch($query, $search);
            })
            ->orderBy($sortColumn, Formatters::sortDirection($sortDirection));
    }

    /**
     * @param  Builder<Volume>  $query
     */
    private static function applySearch(Builder $query, string $search): void
    {
        $query->where(function (Builder $q) use ($search) {
            $q->where('name', 'like', "%{$search}%")
                ->orWhere('type', 'like', "%{$search}%");
        });
    }
}
