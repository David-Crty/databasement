<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Actions\DatabaseServer\CreateDatabaseServerAction;
use App\Actions\DatabaseServer\UpdateDatabaseServerAction;
use App\Enums\DatabaseType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDatabaseServerRequest;
use App\Http\Requests\Web\DatabaseServer\ShowDatabaseServerFormRequest;
use App\Http\Requests\Web\DatabaseServer\UpdateDatabaseServerRequest;
use App\Http\Resources\Web\DatabaseServer\BackupConfigurationFormResource;
use App\Http\Resources\Web\DatabaseServer\DatabaseServerFormOptions;
use App\Http\Resources\Web\DatabaseServer\DatabaseServerFormResource;
use App\Http\Resources\Web\DatabaseServer\DatabaseTypeResource;
use App\Http\Toast;
use App\Models\BackupSchedule;
use App\Models\DatabaseServer;
use App\Services\CurrentOrganization;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class DatabaseServerController extends Controller
{
    public function create(ShowDatabaseServerFormRequest $request): Response
    {
        return Inertia::render('database-server/create', $this->formProps());
    }

    public function store(CreateDatabaseServerRequest $request, CurrentOrganization $organization): RedirectResponse
    {
        CreateDatabaseServerAction::run(
            $organization->model(),
            $request->serverAttributes(),
            backups: $request->backups(),
            sshConfig: $request->sshConfig(),
            notificationChannelIds: $request->notificationChannelIds(),
        );

        Toast::success(__('Database server created successfully!'));

        return to_route('database-servers.index');
    }

    public function edit(ShowDatabaseServerFormRequest $request, DatabaseServer $server): Response
    {
        return Inertia::render('database-server/edit', [
            ...$this->formProps(),
            'server' => fn () => new DatabaseServerFormResource($server->load('sshConfig')),
            'returnUrl' => $request->returnUrl($server),
        ]);
    }

    public function update(UpdateDatabaseServerRequest $request, DatabaseServer $server): RedirectResponse
    {
        UpdateDatabaseServerAction::run(
            $server,
            $request->serverAttributes(),
            backups: $request->backups(),
            sshConfig: $request->sshConfig(),
            notificationChannelIds: $request->notificationChannelIds(),
        );

        Toast::success(__('Database server updated successfully!'));

        return redirect($request->returnUrl());
    }

    /**
     * The props the create and edit pages share: the types, what to pick
     * from, and the card a new backup configuration starts as.
     *
     * @return array<string, mixed>
     */
    private function formProps(): array
    {
        return [
            'types' => DatabaseTypeResource::list(DatabaseType::cases()),
            'agents' => fn () => DatabaseServerFormOptions::agents(),
            'volumes' => fn () => DatabaseServerFormOptions::volumes(),
            'schedules' => fn () => DatabaseServerFormOptions::schedules(),
            'sshConfigs' => fn () => DatabaseServerFormOptions::sshConfigs(),
            'notificationChannels' => fn () => DatabaseServerFormOptions::notificationChannels(),
            'datePlaceholders' => DatabaseServerFormOptions::datePlaceholders(),
            'newBackup' => fn () => BackupConfigurationFormResource::defaults(BackupSchedule::query()->where('name', 'Daily')->value('id')),
        ];
    }
}
