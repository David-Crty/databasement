<?php

namespace App\Http\Controllers\Web\Snapshot;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Snapshot\CreateSnapshotLockRequest;
use App\Http\Requests\Web\Snapshot\DeleteSnapshotLockRequest;
use App\Http\Toast;
use App\Models\Snapshot;
use Illuminate\Http\RedirectResponse;

/**
 * A locked snapshot is kept out of automatic cleanup and cannot be deleted.
 */
class SnapshotLockController extends Controller
{
    public function store(CreateSnapshotLockRequest $request, Snapshot $snapshot): RedirectResponse
    {
        $request->snapshot()->update(['locked' => true]);

        Toast::success(__('Snapshot locked. Automatic cleanup will keep it.'));

        return back();
    }

    public function destroy(DeleteSnapshotLockRequest $request, Snapshot $snapshot): RedirectResponse
    {
        $request->snapshot()->update(['locked' => false]);

        Toast::success(__('Snapshot unlocked.'));

        return back();
    }
}
