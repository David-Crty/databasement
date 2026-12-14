<?php

namespace App\Http\Controllers\Web\Configuration;

use App\Actions\BackupSchedule\CreateBackupScheduleAction;
use App\Actions\BackupSchedule\DeleteBackupScheduleAction;
use App\Actions\BackupSchedule\UpdateBackupScheduleAction;
use App\Exceptions\Backup\BackupScheduleInUseException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Configuration\CreateBackupScheduleRequest;
use App\Http\Requests\Web\Configuration\DeleteBackupScheduleRequest;
use App\Http\Requests\Web\Configuration\UpdateBackupScheduleRequest;
use App\Http\Toast;
use App\Models\BackupSchedule;
use Illuminate\Http\RedirectResponse;

class BackupScheduleController extends Controller
{
    public function store(CreateBackupScheduleRequest $request): RedirectResponse
    {
        CreateBackupScheduleAction::run($request->name(), $request->expression());

        Toast::success(__('Backup schedule saved.'));

        return back();
    }

    public function update(UpdateBackupScheduleRequest $request, BackupSchedule $schedule): RedirectResponse
    {
        UpdateBackupScheduleAction::run($schedule, $request->name(), $request->expression());

        Toast::success(__('Backup schedule saved.'));

        return back();
    }

    public function destroy(DeleteBackupScheduleRequest $request, BackupSchedule $schedule): RedirectResponse
    {
        try {
            DeleteBackupScheduleAction::run($schedule);
        } catch (BackupScheduleInUseException $e) {
            Toast::error($e->backupsCount > 0
                ? __('Cannot delete a schedule that is in use by database servers.')
                : __('Cannot delete a schedule that is in use by scheduled restores.'));

            return back();
        }

        Toast::success(__('Backup schedule deleted.'));

        return back();
    }
}
