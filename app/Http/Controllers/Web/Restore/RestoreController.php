<?php

namespace App\Http\Controllers\Web\Restore;

use App\Actions\Restore\TriggerRestoreAction;
use App\Enums\BackupJobStatus;
use App\Enums\DatabaseType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Restore\CreateRestoreRequest;
use App\Http\Requests\Web\Restore\DeleteRestoreRequest;
use App\Http\Requests\Web\Restore\ListRestoresRequest;
use App\Http\Resources\Web\Restore\RestoreListItemResource;
use App\Http\Resources\Web\SelectOptions;
use App\Http\Toast;
use App\Models\DatabaseServer;
use App\Models\Restore;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class RestoreController extends Controller
{
    public function index(ListRestoresRequest $request): Response
    {
        return Inertia::render('restore/index', [
            'restores' => fn () => RestoreListItemResource::collection(
                $request->filteredQuery()->paginate(15)->withQueryString()
            ),
            'filters' => $request->filters(),
            'options' => fn () => [
                'statuses' => SelectOptions::from(BackupJobStatus::filterOptions()),
                // Only servers that produced a snapshot can be a source.
                'sourceServers' => SelectOptions::from(DatabaseServer::toSelectOptions(fn (Builder $query) => $query->whereHas('snapshots'))),
                'targetServers' => SelectOptions::from(DatabaseServer::toSelectOptions()),
                'types' => SelectOptions::from(DatabaseType::toSelectOptions()),
            ],
            'linkedJob' => $request->linkedJob(),
            'can' => [
                'create' => $request->user()->can('create', Restore::class),
            ],
        ]);
    }

    /**
     * Start a restore from the restore wizard, whichever page opened it.
     */
    public function store(CreateRestoreRequest $request): RedirectResponse
    {
        try {
            TriggerRestoreAction::run(
                snapshot: $request->validSnapshot(),
                targetServer: $request->validTargetServer(),
                schemaName: $request->schemaName(),
                options: $request->options(),
                snapshotFileId: $request->snapshotFileId(),
                triggeredByUserId: $request->user()->id,
            );
        } catch (RuntimeException $exception) {
            report($exception);
            Toast::error(__('Failed to queue restore. Please try again.'));

            return back();
        }

        Toast::success(__('Restore started successfully!'));

        return back();
    }

    public function destroy(DeleteRestoreRequest $request, Restore $restore): RedirectResponse
    {
        $request->restore()->delete();

        Toast::success(__('Restore deleted successfully!'));

        return back();
    }
}
