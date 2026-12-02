<?php

namespace App\Http\Controllers\Web\ScheduledRestore;

use App\Actions\ScheduledRestore\CreateScheduledRestoreAction;
use App\Actions\ScheduledRestore\DeleteScheduledRestoreAction;
use App\Actions\ScheduledRestore\UpdateScheduledRestoreAction;
use App\Enums\DatabaseType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\ScheduledRestore\CreateScheduledRestoreRequest;
use App\Http\Requests\Web\ScheduledRestore\DeleteScheduledRestoreRequest;
use App\Http\Requests\Web\ScheduledRestore\ListScheduledRestoresRequest;
use App\Http\Requests\Web\ScheduledRestore\UpdateScheduledRestoreRequest;
use App\Http\Resources\Web\ScheduledRestore\ScheduledRestoreFormOptions;
use App\Http\Resources\Web\ScheduledRestore\ScheduledRestoreListItemResource;
use App\Http\Resources\Web\SelectOptions;
use App\Http\Toast;
use App\Models\DatabaseServer;
use App\Models\ScheduledRestore;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ScheduledRestoreController extends Controller
{
    public function index(ListScheduledRestoresRequest $request): Response
    {
        return Inertia::render('scheduled-restore/index', [
            'scheduledRestores' => fn () => ScheduledRestoreListItemResource::collection(
                $request->filteredQuery()->paginate(15)->withQueryString()
            ),
            'filters' => $request->filters(),
            'options' => fn () => [
                'enabled' => [
                    ['value' => '1', 'label' => __('Enabled')],
                    ['value' => '0', 'label' => __('Disabled')],
                ],
                'servers' => SelectOptions::from(DatabaseServer::toSelectOptions()),
                'types' => SelectOptions::from(DatabaseType::toSelectOptions()),
            ],
            'form' => fn () => ScheduledRestoreFormOptions::make(),
            'can' => [
                'create' => $request->user()->can('create', ScheduledRestore::class),
            ],
        ]);
    }

    public function store(CreateScheduledRestoreRequest $request): RedirectResponse
    {
        CreateScheduledRestoreAction::run($request->scheduledRestoreAttributes());

        Toast::success(__('Scheduled restore created.'));

        return back();
    }

    public function update(UpdateScheduledRestoreRequest $request, ScheduledRestore $scheduledRestore): RedirectResponse
    {
        UpdateScheduledRestoreAction::run($request->scheduledRestore(), $request->scheduledRestoreAttributes());

        Toast::success(__('Scheduled restore updated.'));

        return back();
    }

    public function destroy(DeleteScheduledRestoreRequest $request, ScheduledRestore $scheduledRestore): RedirectResponse
    {
        DeleteScheduledRestoreAction::run($request->scheduledRestore());

        Toast::success(__('Scheduled restore deleted.'));

        return back();
    }
}
