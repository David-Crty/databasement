<?php

namespace App\Http\Controllers\Web\ScheduledRestore;

use App\Actions\ScheduledRestore\RunScheduledRestoreAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\ScheduledRestore\CreateScheduledRestoreRunRequest;
use App\Http\Toast;
use App\Models\ScheduledRestore;
use Illuminate\Http\RedirectResponse;
use RuntimeException;

class ScheduledRestoreRunController extends Controller
{
    /**
     * A run the target rejects (a validation error) comes back as the page's
     * errors, which the page shows as a toast.
     */
    public function store(CreateScheduledRestoreRunRequest $request, ScheduledRestore $scheduledRestore): RedirectResponse
    {
        try {
            $result = RunScheduledRestoreAction::run($request->scheduledRestore());
        } catch (RuntimeException $exception) {
            report($exception);
            Toast::error(__('Unable to run the scheduled restore.'));

            return back();
        }

        if ($result->skipReason !== null) {
            Toast::warning(ScheduledRestore::skipReasonLabel($result->skipReason));
        } else {
            Toast::success(__('Scheduled restore triggered.'));
        }

        return back();
    }
}
