<?php

namespace App\Http\Controllers\Web\DatabaseServer;

use App\Actions\DatabaseServer\CreateDatabaseServerAction;
use App\Actions\DatabaseServer\DeleteDatabaseServerAction;
use App\Actions\DatabaseServer\UpdateDatabaseServerAction;
use App\Enums\BackupJobStatus;
use App\Enums\DatabaseType;
use App\Enums\NotificationChannelSelection;
use App\Enums\NotificationTrigger;
use App\Exceptions\DatabaseServer\DatabaseServerFilesNotDeletedException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\DatabaseServer\CreateDatabaseServerRequest;
use App\Http\Requests\Web\DatabaseServer\DeleteDatabaseServerRequest;
use App\Http\Requests\Web\DatabaseServer\ListDatabaseServersRequest;
use App\Http\Requests\Web\DatabaseServer\ShowDatabaseServerFormRequest;
use App\Http\Requests\Web\DatabaseServer\ShowDatabaseServerRequest;
use App\Http\Requests\Web\DatabaseServer\UpdateDatabaseServerRequest;
use App\Http\Resources\Web\BackupJob\LatestJobResource;
use App\Http\Resources\Web\DatabaseServer\BackupConfigurationFormResource;
use App\Http\Resources\Web\DatabaseServer\DatabaseServerFormOptions;
use App\Http\Resources\Web\DatabaseServer\DatabaseServerFormResource;
use App\Http\Resources\Web\DatabaseServer\DatabaseServerListItemResource;
use App\Http\Resources\Web\DatabaseServer\DatabaseServerResource;
use App\Http\Resources\Web\DatabaseServer\DatabaseTypeResource;
use App\Http\Resources\Web\SelectOptions;
use App\Http\Toast;
use App\Models\BackupSchedule;
use App\Models\DatabaseServer;
use App\Models\NotificationChannel;
use App\Models\Restore;
use App\Queries\BackupJobQuery;
use App\Queries\DatabaseServerQuery;
use App\Services\CurrentOrganization;
use App\Support\Formatters;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class DatabaseServerController extends Controller
{
    public function index(ListDatabaseServersRequest $request): Response
    {
        return Inertia::render('database-server/index', [
            'servers' => fn () => DatabaseServerListItemResource::collection(
                $request->filteredQuery()->paginate(10)->withQueryString()
            ),
            'filters' => $request->filters(),
            'options' => fn () => [
                'types' => SelectOptions::from(DatabaseType::toSelectOptions()),
            ],
            'notificationChannelsCount' => fn () => NotificationChannel::count(),
            'can' => [
                'create' => $request->user()->can('viewForm', DatabaseServer::class),
            ],
        ]);
    }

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

    public function show(ShowDatabaseServerRequest $request, DatabaseServer $server): Response
    {
        $user = $request->user();

        return Inertia::render('database-server/show', [
            'server' => fn () => new DatabaseServerResource($server->loadMissing(['sshConfig', 'agent', 'backups.volumes', 'backups.backupSchedule'])),
            'stats' => fn () => $this->stats($server),
            'notifications' => fn () => $this->notifications($server),
            'connection' => Inertia::defer(fn () => DatabaseServerQuery::connectionStatus($server), 'connection'),
            'latestJobs' => Inertia::defer(fn () => LatestJobResource::list(BackupJobQuery::latest($server->id, $request->jobStatus())), 'jobs'),
            'jobFilters' => fn () => [
                'status' => $request->jobStatus()->value ?? 'all',
                'options' => [['value' => 'all', 'label' => __('All')], ...SelectOptions::from(BackupJobStatus::filterOptions())],
            ],
            'can' => fn () => [
                'backup' => $server->backups_enabled && $server->backups()->exists() && $user->can('backup', $server),
                'restore' => $user->can('restore', $server),
                'adminer' => $server->supportsAdminer() && $user->can('adminer', DatabaseServer::class),
                'update' => $user->can('viewForm', $server),
                'delete' => $user->can('delete', $server),
            ],
        ]);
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

    public function destroy(DeleteDatabaseServerRequest $request, DatabaseServer $server): RedirectResponse
    {
        try {
            DeleteDatabaseServerAction::run($server, $request->keepFiles());
        } catch (DatabaseServerFilesNotDeletedException) {
            Toast::error(__('The database server was kept because some backup files could not be deleted. Try again, or delete it while keeping the files.'));

            return back();
        }

        Toast::success(__('Database server deleted successfully!'));

        return redirect($request->returnUrl());
    }

    /**
     * Completed snapshots and their size, restores onto the server, and every
     * snapshot a deletion would take with it.
     *
     * @return array{snapshotsCount: int, snapshotsSize: string|null, restoresCount: int, deleteSnapshotCount: int}
     */
    private function stats(DatabaseServer $server): array
    {
        $completed = $server->snapshots()->completed()
            ->toBase()
            ->selectRaw('count(*) as total, coalesce(sum(file_size), 0) as size')
            ->first();
        $count = (int) $completed->total;

        return [
            'snapshotsCount' => $count,
            'snapshotsSize' => $count > 0 ? Formatters::humanFileSize((int) $completed->size) : null,
            'restoresCount' => Restore::where('target_server_id', $server->id)->count(),
            'deleteSnapshotCount' => $server->snapshots()->count(),
        ];
    }

    /**
     * The trigger, and the channels actually delivered to (none when the
     * trigger is off).
     *
     * @return array{trigger: string, label: string, selection: string, channels: list<array{name: string, type: string, typeLabel: string}>}
     */
    private function notifications(DatabaseServer $server): array
    {
        $trigger = $server->notification_trigger;
        $channels = match (true) {
            $trigger === NotificationTrigger::None => collect(),
            $server->notification_channel_selection === NotificationChannelSelection::All => NotificationChannel::orderBy('name')->get(),
            default => $server->notificationChannels()->get(),
        };

        return [
            'trigger' => $trigger->value,
            'label' => $trigger->label(),
            'selection' => $server->notification_channel_selection->value,
            'channels' => array_values($channels->map(fn (NotificationChannel $channel) => [
                'name' => $channel->name,
                'type' => $channel->type->value,
                'typeLabel' => $channel->type->label(),
            ])->all()),
        ];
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
