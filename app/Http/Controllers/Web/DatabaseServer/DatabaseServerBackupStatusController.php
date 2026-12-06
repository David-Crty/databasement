<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\UpdateDatabaseServerBackupStatusRequest;
use App\Http\Toast;
use App\Models\DatabaseServer;
use Illuminate\Http\RedirectResponse;

/**
 * Turns a server's backups on or off.
 */
class DatabaseServerBackupStatusController extends Controller
{
    public function update(UpdateDatabaseServerBackupStatusRequest $request, DatabaseServer $server): RedirectResponse
    {
        $request->databaseServer()->update(['backups_enabled' => $request->enabled()]);

        Toast::success($request->enabled() ? __('Backups enabled successfully!') : __('Backups disabled successfully!'));

        return back();
    }
}
