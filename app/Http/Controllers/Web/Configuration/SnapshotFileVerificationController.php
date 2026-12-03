<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateSnapshotFileVerificationRequest;
use App\Http\Toast;
use App\Jobs\VerifySnapshotFileJob;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;

class SnapshotFileVerificationController extends Controller
{
    public function store(CreateSnapshotFileVerificationRequest $request, CurrentOrganization $organization): RedirectResponse
    {
        VerifySnapshotFileJob::dispatch($organization->id());

        Toast::success(__('Snapshot file verification job dispatched.'));

        return back();
    }
}
