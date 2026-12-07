<?php

use App\Models\DatabaseServer;
use App\Queries\DashboardQuery;
use Illuminate\Support\Carbon;

test('the jobs per day count a job on the local day it was created, ahead of UTC', function () {
    config(['app.display_timezone' => 'Europe/Paris']);
    Carbon::setTestNow(Carbon::parse('2026-01-03 12:00:00', 'UTC'));

    $snapshot = pendingSnapshot(DatabaseServer::factory()->create(['database_names' => ['app']]));
    $snapshot->job->forceFill(['status' => 'completed', 'created_at' => Carbon::parse('2025-12-31 23:30:00', 'UTC')])->save();

    $days = DashboardQuery::jobsPerDay(3);

    expect($days[0]['date']->format('Y-m-d'))->toBe('2026-01-01')
        ->and($days[0]['counts']['completed'])->toBe(1);
});
