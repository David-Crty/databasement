<?php

namespace App\Http\Controllers\Web\Dashboard;

use App\Enums\BackupJobStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Dashboard\ShowDashboardRequest;
use App\Http\Resources\Web\BackupJob\LatestJobResource;
use App\Http\Resources\Web\Dashboard\DashboardCards;
use App\Http\Resources\Web\Dashboard\JobGridItemResource;
use App\Http\Resources\Web\SelectOptions;
use App\Queries\BackupJobQuery;
use App\Queries\DashboardQuery;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Every card is deferred, so the page paints at once with its skeletons;
     * the page polls the cards that change while it is open.
     */
    public function index(ShowDashboardRequest $request): Response
    {
        return Inertia::render('dashboard/index', [
            'filters' => $request->filters(),
            'statusOptions' => fn () => [
                ['value' => 'all', 'label' => __('All')],
                ...SelectOptions::from(BackupJobStatus::filterOptions()),
            ],
            'snapshots' => Inertia::defer(DashboardCards::snapshots(...), 'stats'),
            'storage' => Inertia::defer(DashboardCards::storage(...), 'stats'),
            'successRate' => Inertia::defer(DashboardCards::successRate(...), 'stats'),
            'jobsActivity' => Inertia::defer(DashboardCards::jobsActivity(...), 'charts'),
            'storageDistribution' => Inertia::defer(DashboardCards::storageDistribution(...), 'charts'),
            'latestJobs' => Inertia::defer(fn () => LatestJobResource::list(BackupJobQuery::latest(status: $request->jobStatus())), 'jobs'),
            'jobStatusGrid' => Inertia::defer(fn () => JobGridItemResource::list(DashboardQuery::recentJobs()), 'jobs'),
        ]);
    }
}
