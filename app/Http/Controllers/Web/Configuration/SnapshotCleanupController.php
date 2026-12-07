<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateSnapshotCleanupRequest;
use App\Http\Toast;
use App\Jobs\CleanupExpiredSnapshotsJob;
use Illuminate\Http\RedirectResponse;

class SnapshotCleanupController extends Controller
{
    public function store(CreateSnapshotCleanupRequest $request): RedirectResponse
    {
        CleanupExpiredSnapshotsJob::dispatch();

        Toast::success(__('Snapshot cleanup job dispatched.'));

        return back();
    }
}
