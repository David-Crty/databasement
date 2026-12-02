<?php

namespace App\Http\Controllers\Web\Snapshot;

use App\Actions\Snapshot\DispatchSnapshotDeletionAction;
use App\Enums\BackupJobStatus;
use App\Enums\DatabaseType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Snapshot\DeleteSnapshotRequest;
use App\Http\Requests\Web\Snapshot\ListSnapshotsRequest;
use App\Http\Resources\Web\SelectOptions;
use App\Http\Resources\Web\Snapshot\SnapshotListItemResource;
use App\Http\Toast;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SnapshotController extends Controller
{
    public function index(ListSnapshotsRequest $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('snapshot/index', [
            'snapshots' => fn () => SnapshotListItemResource::collection(
                $request->filteredQuery()->paginate(15)->withQueryString()
            ),
            'filters' => $request->filters(),
            'options' => fn () => [
                'statuses' => SelectOptions::from(BackupJobStatus::filterOptions()),
                'servers' => SelectOptions::from(DatabaseServer::toSelectOptions()),
                'types' => SelectOptions::from(DatabaseType::toSelectOptions()),
                'flags' => [
                    ['value' => 'missing', 'label' => __('File missing')],
                    ['value' => 'locked', 'label' => __('Locked')],
                ],
            ],
            'linkedJob' => $request->linkedJob(),
            'can' => [
                'bulkDelete' => $user->can('deleteAny', Snapshot::class),
            ],
        ]);
    }

    /**
     * The deletion runs on the queue, since removing files from remote
     * volumes takes a while. The demo user's deletions are a no-op.
     */
    public function destroy(DeleteSnapshotRequest $request, Snapshot $snapshot): RedirectResponse
    {
        if ($request->user()->isDemo()) {
            Toast::warning(__('Demo mode is enabled. Snapshots are not deleted.'));

            return back();
        }

        $queued = DispatchSnapshotDeletionAction::run(Snapshot::query()->whereKey($request->snapshot()->id), $request->keepFiles());

        Toast::success(trans_choice(
            ':count snapshot will be deleted in the background.|:count snapshots will be deleted in the background.',
            $queued,
            ['count' => $queued],
        ));

        return back();
    }
}
