<?php

use App\Enums\SnapshotFileStatus;
use App\Models\BackupJob;
use App\Models\DatabaseServer;
use App\Models\Restore;
use App\Models\Snapshot;
use App\Models\User;
use App\Models\Volume;
use App\Support\Formatters;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * A snapshot of the server whose job ended with the given status.
 */
function dashboardSnapshot(DatabaseServer $server, string $status = 'completed', ?int $size = null): Snapshot
{
    $snapshot = pendingSnapshot($server);
    $snapshot->job->update(['status' => $status]);

    if ($size !== null) {
        $snapshot->update(['file_size' => $size]);
    }

    if ($status === 'completed') {
        $snapshot->files()->update(['status' => SnapshotFileStatus::Completed]);
    }

    return $snapshot->refresh();
}

test('guests are sent to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

test('any member gets the page at once and its cards as deferred props', function () {
    $volume = Volume::factory()->create(['name' => 'main-s3']);
    $server = DatabaseServer::factory()->create(['name' => 'Production', 'database_names' => ['app']]);
    $server->backups->first()->volumes()->sync([$volume->id]);

    $verified = dashboardSnapshot($server, size: 3 * 1024 * 1024);
    $verified->files()->update(['file_verified_at' => now()]);
    $missing = dashboardSnapshot($server, size: 1024 * 1024);
    $missing->files()->update(['file_exists' => false, 'file_verified_at' => now()]);
    dashboardSnapshot($server, 'failed');
    dashboardSnapshot($server, 'running');
    Restore::factory()->withStatus('pending')->create([
        'snapshot_id' => $verified->id,
        'target_server_id' => DatabaseServer::factory()->create(['name' => 'Staging'])->id,
        'schema_name' => 'app_copy',
    ]);

    $response = $this->actingAs(User::factory()->withAbilities([])->create())
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/index')
            ->where('filters', ['status' => 'all'])
            ->where('statusOptions.0', ['value' => 'all', 'label' => 'All'])
            ->where('statusOptions.2', ['value' => 'failed', 'label' => 'Failed'])
            ->missing('snapshots')
            ->missing('jobsActivity')
            ->missing('latestJobs')
            ->loadDeferredProps('stats', fn (Assert $reload) => $reload
                ->where('snapshots', ['total' => 2, 'verified' => 2, 'missing' => 1, 'totalLabel' => '2'])
                ->where('storage.total', Formatters::humanFileSize(4 * 1024 * 1024))
                ->where('successRate', ['rate' => 66.7, 'tone' => 'error', 'running' => 1])
                ->missing('latestJobs')
            )
            ->loadDeferredProps('charts', fn (Assert $reload) => $reload
                ->has('jobsActivity.labels', 14)
                ->where('jobsActivity.series', fn ($series) => $series->pluck('status')->all() === ['completed', 'failed', 'running', 'pending'])
                ->where('jobsActivity.series.0.counts.13', 2)
                ->where('jobsActivity.series.3.counts.13', 1)
                ->where('storageDistribution', [['label' => 'main-s3 (4 MB)', 'bytes' => 4 * 1024 * 1024, 'size' => '4 MB']])
            )
            ->loadDeferredProps('jobs', fn (Assert $reload) => $reload
                ->has('latestJobs', 5)
                ->where('latestJobs.0.status', 'running')
                ->where('latestJobs.0.kind', 'backup')
                ->where('latestJobs.0.server', ['id' => $server->id, 'name' => 'Production'])
                ->where('latestJobs.0.databaseName', 'app')
                ->where('latestJobs.0.databaseType', $server->database_type->value)
                ->has('jobStatusGrid', 5)
            )
        );

    exportPageFixture($response, withDeferred: true);
});

test('a restore shows its target server, schema and the type of its snapshot', function () {
    $snapshot = Snapshot::factory()->create(['database_name' => 'app']);
    $target = DatabaseServer::factory()->create(['name' => 'Staging']);
    $restore = Restore::factory()->withStatus('completed')->create([
        'snapshot_id' => $snapshot->id,
        'target_server_id' => $target->id,
        'schema_name' => 'app_copy',
    ]);
    $snapshot->job->forceFill(['created_at' => now()->subHour()])->save();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->loadDeferredProps('jobs', fn (Assert $reload) => $reload
                ->where('latestJobs.0.id', $restore->backup_job_id)
                ->where('latestJobs.0.kind', 'restore')
                ->where('latestJobs.0.server', ['id' => $target->id, 'name' => 'Staging'])
                ->where('latestJobs.0.databaseName', 'app_copy')
                ->where('latestJobs.0.databaseType', $snapshot->database_type->value)
                ->where('jobStatusGrid.0.kind', 'restore')
                ->where('jobStatusGrid.0.server', 'Staging')
                ->where('jobStatusGrid.0.database', 'app')
                ->where('jobStatusGrid.1.kind', 'backup')
            )
        );
});

test('an empty organization gets empty cards', function () {
    $response = $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->where('snapshots', ['total' => 0, 'verified' => 0, 'missing' => 0, 'totalLabel' => '0'])
                ->where('storage.total', '0 B')
                ->where('successRate', ['rate' => 0, 'tone' => 'error', 'running' => 0])
                ->where('storageDistribution', [])
                ->where('latestJobs', [])
                ->where('jobStatusGrid', [])
            )
        );

    exportPageFixture($response, 'empty', withDeferred: true);
});

test('the success rate counts only the finished jobs of the last 30 days', function () {
    $server = DatabaseServer::factory()->create(['database_names' => ['app']]);
    foreach (range(1, 9) as $i) {
        dashboardSnapshot($server);
    }
    dashboardSnapshot($server, 'failed');
    dashboardSnapshot($server, 'failed')->job->forceFill(['created_at' => now()->subDays(31)])->save();
    dashboardSnapshot($server, 'cancelled');

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->loadDeferredProps('stats', fn (Assert $reload) => $reload
                ->where('successRate', ['rate' => 90, 'tone' => 'success', 'running' => 0])
            )
        );
});

test('the latest jobs are filtered on a status from the query string', function () {
    $completed = DatabaseServer::factory()->create(['name' => 'Completed Server', 'database_names' => ['app']]);
    $failed = DatabaseServer::factory()->create(['name' => 'Failed Server', 'database_names' => ['app']]);
    dashboardSnapshot($completed);
    dashboardSnapshot($failed, 'failed');

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard', ['status' => 'failed']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.status', 'failed')
            ->reloadOnly(['latestJobs', 'filters'], fn (Assert $reload) => $reload
                ->has('latestJobs', 1)
                ->where('latestJobs.0.server.name', 'Failed Server')
                ->missing('jobStatusGrid')
            )
        );
});

test('an unknown status is rejected', function () {
    $this->actingAs(User::factory()->create())
        ->from(route('dashboard'))
        ->get(route('dashboard', ['status' => 'exploded']))
        ->assertSessionHasErrors('status');
});

test('the poll reads only the cards that change', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->reloadOnly(['snapshots', 'storage', 'successRate', 'latestJobs', 'jobStatusGrid'], fn (Assert $reload) => $reload
                ->missing('jobsActivity')
                ->missing('storageDistribution')
                ->missing('statusOptions')
            )
        );
});

test('every card counts only the current organization', function () {
    $foreignSnapshot = foreignSnapshot();
    $foreignSnapshot->update(['file_size' => 999_000]);
    $foreignSnapshot->files()->update(['file_exists' => false, 'file_verified_at' => now()]);
    $foreignRunning = foreignSnapshot();
    $foreignRunning->job->update(['status' => 'running']);
    foreignRestore();

    $server = DatabaseServer::factory()->create(['name' => 'Own server', 'database_names' => ['app']]);
    $own = dashboardSnapshot($server, size: 1024);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->where('snapshots', ['total' => 1, 'verified' => 0, 'missing' => 0, 'totalLabel' => '1'])
                ->where('storage.total', Formatters::humanFileSize(1024))
                ->where('successRate', ['rate' => 100, 'tone' => 'success', 'running' => 0])
                ->where('jobsActivity.series.0.counts.13', 1)
                ->where('jobsActivity.series.2.counts.13', 0)
                ->has('storageDistribution', 1)
                ->where('latestJobs', fn ($jobs) => $jobs->pluck('id')->all() === [$own->backup_job_id])
                ->where('jobStatusGrid', fn ($jobs) => $jobs->pluck('id')->all() === [$own->backup_job_id])
            )
        );

    expect(BackupJob::count())->toBeGreaterThan(1);
});
