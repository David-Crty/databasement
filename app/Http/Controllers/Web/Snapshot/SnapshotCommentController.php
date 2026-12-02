<?php

namespace App\Http\Controllers\Web\Snapshot;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Snapshot\UpdateSnapshotCommentRequest;
use App\Http\Toast;
use App\Models\Snapshot;
use Illuminate\Http\RedirectResponse;

class SnapshotCommentController extends Controller
{
    public function update(UpdateSnapshotCommentRequest $request, Snapshot $snapshot): RedirectResponse
    {
        $request->snapshot()->update(['comment' => $request->comment()]);

        Toast::success(__('Snapshot comment saved.'));

        return back();
    }
}
