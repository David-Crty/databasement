<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDatabaseServerAdminerSessionRequest;
use App\Models\DatabaseServer;
use Illuminate\Http\JsonResponse;

/**
 * Points Adminer at a server (JSON): AdminerController logs in to the server
 * kept in the session on its first load.
 */
class DatabaseServerAdminerSessionController extends Controller
{
    public function store(CreateDatabaseServerAdminerSessionRequest $request, DatabaseServer $server): JsonResponse
    {
        $request->session()->put('adminer_server_id', $request->databaseServer()->id);

        return response()->json(['url' => route('adminer')]);
    }
}
