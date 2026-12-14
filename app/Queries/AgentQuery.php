<?php

namespace App\Queries;

use App\Models\Agent;
use App\Support\Formatters;
use Illuminate\Database\Eloquent\Builder;

class AgentQuery
{
    private const ALLOWED_SORT_COLUMNS = [
        'name',
        'last_heartbeat_at',
        'created_at',
    ];

    /**
     * The agents index: search by name, sort, and each agent's server count.
     *
     * @return Builder<Agent>
     */
    public static function buildFromParams(
        string $search = '',
        string $sortColumn = 'created_at',
        string $sortDirection = 'desc'
    ): Builder {
        return Agent::query()
            ->withCount('databaseServers')
            ->when($search !== '', fn (Builder $query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy(Formatters::sortColumn($sortColumn, self::ALLOWED_SORT_COLUMNS), Formatters::sortDirection($sortDirection));
    }
}
