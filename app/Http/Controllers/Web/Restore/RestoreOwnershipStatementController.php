<?php

namespace App\Http\Controllers\Web\Restore;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Restore\ListRestoreOwnershipStatementsRequest;
use App\Services\Backup\Databases\PostgresqlDatabase;
use Illuminate\Http\JsonResponse;

class RestoreOwnershipStatementController extends Controller
{
    /**
     * The statements previewed under the owner field (JSON).
     */
    public function index(ListRestoreOwnershipStatementsRequest $request): JsonResponse
    {
        return response()->json([
            'statements' => array_values(PostgresqlDatabase::ownershipStatements(
                $request->database(),
                $request->owner(),
                $request->preservesPrivileges(),
            )),
        ]);
    }
}
