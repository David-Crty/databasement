<?php

namespace App\Http\Controllers\Web\BackupJob;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\BackupJob\ShowBackupJobRequest;
use App\Http\Resources\Web\BackupJob\JobLogsResource;
use App\Models\BackupJob;
use Illuminate\Http\JsonResponse;

class BackupJobController extends Controller
{
    /**
     * The job and its logs, for the logs modal of any page.
     */
    public function show(ShowBackupJobRequest $request, BackupJob $backupJob): JsonResponse
    {
        return response()->json(new JobLogsResource($request->jobWithContext()));
    }
}
