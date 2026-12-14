<?php

namespace App\Http\Controllers\Web\Restore;

use App\Enums\DatabaseType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Restore\ShowRestoreTargetRequest;
use App\Models\DatabaseServer;
use App\Models\SnapshotFile;
use App\Queries\RestoreOptionsQuery;
use App\Services\Backup\Databases\DatabaseProvider;
use Illuminate\Http\JsonResponse;

/**
 * The destination of a restore (JSON), read when the wizard or the scheduled
 * restore form picks a target server.
 */
class RestoreTargetController extends Controller
{
    public function show(ShowRestoreTargetRequest $request, DatabaseServer $databaseServer, DatabaseProvider $databases): JsonResponse
    {
        $target = $request->targetServer();
        $snapshot = $request->snapshot();

        return response()->json([
            'target' => [
                'id' => $target->id,
                'name' => $target->name,
                'type' => $target->database_type->value,
                'typeLabel' => $target->database_type->label(),
            ],
            'databases' => $this->existingDatabases($databases, $target),
            // SQLite restores over the file the server points at.
            'schemaName' => $snapshot === null ? null : ($target->database_type === DatabaseType::SQLITE
                ? ($target->resolveDatabaseNames()[0] ?? $snapshot->database_name)
                : $snapshot->database_name),
            'files' => $snapshot === null ? [] : RestoreOptionsQuery::sourceCopies($snapshot, $target)
                ->map(fn (SnapshotFile $file) => ['value' => $file->id, 'label' => $file->volume->name])
                ->values(),
        ]);
    }

    /**
     * The databases already on the server, or none when it cannot be reached:
     * the form stays usable with an offline target.
     *
     * @return list<string>
     */
    private function existingDatabases(DatabaseProvider $databases, DatabaseServer $target): array
    {
        try {
            return array_values($databases->listDatabasesForServer($target));
        } catch (\Exception) {
            return [];
        }
    }
}
