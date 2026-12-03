<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\ListDatabaseServerBackupDatabasesRequest;
use App\Models\DatabaseServer;
use App\Queries\BackupDatabaseOptionsQuery;
use Illuminate\Http\JsonResponse;

/**
 * The databases each backup configuration of a server can back up now
 * (JSON), read by the "Backup selected databases" modal.
 */
class DatabaseServerBackupDatabaseController extends Controller
{
    public function index(ListDatabaseServerBackupDatabasesRequest $request, DatabaseServer $server, BackupDatabaseOptionsQuery $options): JsonResponse
    {
        return response()->json([
            'configurations' => $options->forServer($request->databaseServer()),
        ]);
    }
}
