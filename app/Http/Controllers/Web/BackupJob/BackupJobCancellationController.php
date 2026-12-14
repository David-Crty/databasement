<?php

namespace App\Http\Controllers\Web\BackupJob;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\BackupJob\CreateBackupJobCancellationRequest;
use App\Http\Toast;
use App\Models\BackupJob;
use Illuminate\Http\RedirectResponse;

class BackupJobCancellationController extends Controller
{
    public function store(CreateBackupJobCancellationRequest $request, BackupJob $backupJob): RedirectResponse
    {
        $job = $request->job();

        if ($job->status->isInProgress() && $job->cancel($request->user()->name)) {
            Toast::success(__('Job cancelled.'));
        } else {
            Toast::error(__('The job already finished.'));
        }

        return back();
    }
}
