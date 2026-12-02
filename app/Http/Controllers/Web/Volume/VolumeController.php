<?php

namespace App\Http\Controllers\Web\Volume;

use App\Actions\Volume\CreateVolumeAction;
use App\Actions\Volume\DeleteVolumeAction;
use App\Actions\Volume\UpdateVolumeAction;
use App\Enums\VolumeType;
use App\Exceptions\Volume\VolumeFilesNotDeletedException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Volume\CreateVolumeRequest;
use App\Http\Requests\Web\Volume\DeleteVolumeRequest;
use App\Http\Requests\Web\Volume\ListVolumesRequest;
use App\Http\Requests\Web\Volume\ShowVolumeFormRequest;
use App\Http\Requests\Web\Volume\UpdateVolumeRequest;
use App\Http\Resources\Web\Volume\VolumeFormResource;
use App\Http\Resources\Web\Volume\VolumeListItemResource;
use App\Http\Resources\Web\Volume\VolumeTypeResource;
use App\Http\Toast;
use App\Models\Volume;
use App\Queries\VolumeQuery;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class VolumeController extends Controller
{
    public function index(ListVolumesRequest $request): Response
    {
        return Inertia::render('volume/index', [
            'volumes' => fn () => VolumeListItemResource::collection(
                VolumeQuery::buildFromParams($request->search(), $request->sortColumn(), $request->sortDirection())
                    ->paginate(10)
                    ->withQueryString()
            ),
            'filters' => $request->filters(),
            'can' => [
                'create' => $request->user()->can('viewForm', Volume::class),
            ],
        ]);
    }

    public function create(ShowVolumeFormRequest $request): Response
    {
        return Inertia::render('volume/create', [
            'types' => VolumeTypeResource::list(VolumeType::cases()),
        ]);
    }

    public function store(CreateVolumeRequest $request, CurrentOrganization $organization): RedirectResponse
    {
        CreateVolumeAction::run($organization->model(), $request->type(), $request->name(), $request->config());

        Toast::success(__('Volume created successfully!'));

        return to_route('volumes.index');
    }

    public function edit(ShowVolumeFormRequest $request, Volume $volume): Response
    {
        return Inertia::render('volume/edit', [
            'volume' => new VolumeFormResource($volume),
            'types' => VolumeTypeResource::list(VolumeType::cases()),
        ]);
    }

    public function update(UpdateVolumeRequest $request, Volume $volume): RedirectResponse
    {
        UpdateVolumeAction::run($volume, $request->name(), $request->config());

        Toast::success(__('Volume updated successfully!'));

        return to_route('volumes.index');
    }

    public function destroy(DeleteVolumeRequest $request, Volume $volume): RedirectResponse
    {
        try {
            DeleteVolumeAction::run($volume, $request->keepFiles());
        } catch (VolumeFilesNotDeletedException) {
            Toast::error(__('The volume was kept because some backup files could not be deleted from it. Try again, or delete it while keeping the files.'));

            return back();
        }

        Toast::success(__('Volume deleted successfully!'));

        return back();
    }
}
