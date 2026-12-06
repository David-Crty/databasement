<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Actions\Backup\TriggerBackupsAction;
use App\Http\BackupRunToast;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDatabaseServerBackupRequest;
use App\Models\DatabaseServer;
use Illuminate\Http\RedirectResponse;

/**
 * "Backup now" on a server: all its backup configurations, one of them, or
 * only some databases of each.
 */
class DatabaseServerBackupController extends Controller
{
    public function store(CreateDatabaseServerBackupRequest $request, DatabaseServer $server): RedirectResponse
    {
        $result = TriggerBackupsAction::run($request->backups(), $request->user()->id, $request->databaseNames());

        BackupRunToast::flash($result, single: $request->backupId() !== null);

        return back();
    }
}
