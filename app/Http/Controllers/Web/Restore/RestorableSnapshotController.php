<?php

namespace App\Http\Controllers\Web\Restore;

use App\Enums\DatabaseType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Restore\ListRestorableSnapshotsRequest;
use App\Http\Requests\Web\Restore\ShowRestorableSnapshotRequest;
use App\Http\Resources\Web\Restore\RestorableSnapshotResource;
use App\Http\Resources\Web\SelectOptions;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Queries\RestoreOptionsQuery;
use Illuminate\Http\JsonResponse;

/**
 * The snapshots the restore wizard offers (JSON), so the wizard works on any
 * page that opens it.
 */
class RestorableSnapshotController extends Controller
{
    /**
     * A page of the picker, with its server and type filters.
     */
    public function index(ListRestorableSnapshotsRequest $request): JsonResponse
    {
        $target = $request->targetServer();

        return RestorableSnapshotResource::collection($request->snapshotsQuery()->paginate(20)->withQueryString())
            ->additional([
                'target' => $target ? [
                    'name' => $target->name,
                    'type' => $target->database_type->value,
                    'typeLabel' => $target->database_type->label(),
                ] : null,
                'servers' => RestoreOptionsQuery::sourceServers($request->databaseType())
                    ->map(fn (DatabaseServer $server) => ['value' => $server->id, 'label' => $server->name])
                    ->values(),
                'types' => SelectOptions::from(DatabaseType::toSelectOptions(fn (DatabaseType $type): bool => $type !== DatabaseType::REDIS)),
            ])
            ->response();
    }

    /**
     * The chosen snapshot and the servers it can be restored onto.
     */
    public function show(ShowRestorableSnapshotRequest $request, Snapshot $snapshot): JsonResponse
    {
        $restorable = $request->snapshot()->loadMissing('databaseServer');

        return response()->json([
            'snapshot' => new RestorableSnapshotResource($restorable),
            'targets' => RestoreOptionsQuery::targetServers($restorable->database_type)
                ->map(fn (DatabaseServer $server) => ['value' => $server->id, 'label' => RestoreOptionsQuery::serverLabel($server)])
                ->values(),
        ]);
    }
}
