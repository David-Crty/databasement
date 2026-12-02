<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\ShowDatabaseServerConnectionStatusRequest;
use App\Models\DatabaseServer;
use App\Queries\DatabaseServerQuery;
use Illuminate\Http\JsonResponse;

/**
 * Whether a server answers (JSON). Each row of the servers list asks on its
 * own, so the tests run side by side rather than one after the other.
 */
class DatabaseServerConnectionStatusController extends Controller
{
    public function show(ShowDatabaseServerConnectionStatusRequest $request, DatabaseServer $server): JsonResponse
    {
        return response()->json(DatabaseServerQuery::connectionStatus($request->databaseServer()));
    }
}
