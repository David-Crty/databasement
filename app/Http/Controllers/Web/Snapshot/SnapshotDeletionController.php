<?php

namespace App\Http\Controllers\Web\Snapshot;

use App\Actions\Snapshot\DispatchSnapshotDeletionAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Snapshot\CreateSnapshotDeletionRequest;
use App\Http\Requests\Web\Snapshot\ShowSnapshotDeletionRequest;
use App\Http\Toast;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;

/**
 * Deleting several snapshots at once: the ticked rows, or every snapshot
 * matching the list's filters.
 */
class SnapshotDeletionController extends Controller
{
    /**
     * How many of the selection would be deleted and how many skipped, for
     * the confirmation (JSON).
     */
    public function create(ShowSnapshotDeletionRequest $request): JsonResponse
    {
        return response()->json($request->counts());
    }

    /**
     * Locked and in-progress snapshots in the selection are skipped. The
     * demo user's deletions are a no-op.
     */
    public function store(CreateSnapshotDeletionRequest $request): RedirectResponse
    {
        if ($request->user()->isDemo()) {
            Toast::warning(__('Demo mode is enabled. Snapshots are not deleted.'));

            return back();
        }

        $queued = DispatchSnapshotDeletionAction::run($request->selectedQuery(), $request->keepFiles());

        Toast::success(trans_choice(
            ':count snapshot will be deleted in the background.|:count snapshots will be deleted in the background.',
            $queued,
            ['count' => $queued],
        ));

        return back();
    }
}
