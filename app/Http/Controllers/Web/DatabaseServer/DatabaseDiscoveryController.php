<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDatabaseDiscoveryRequest;
use App\Services\Backup\Databases\DatabaseProvider;
use Illuminate\Http\JsonResponse;

class DatabaseDiscoveryController extends Controller
{
    /**
     * The databases the form's connection reaches. A server that cannot be
     * listed gives none: the user can still type the names.
     */
    public function store(CreateDatabaseDiscoveryRequest $request, DatabaseProvider $provider): JsonResponse
    {
        if (! $request->discoversDatabases()) {
            return response()->json(['databases' => []]);
        }

        try {
            $databases = $provider->listDatabasesForServer($request->testServer(CreateDatabaseDiscoveryRequest::CONNECT_TIMEOUT_SECONDS));
        } catch (\Exception $e) {
            logger()->error('Failed to list databases for server', [
                'server_id' => $request->databaseServer()?->id,
                'error' => $e->getMessage(),
            ]);
            $databases = [];
        }

        return response()->json(['databases' => array_values($databases)]);
    }
}
