import { Deferred, Head, router, usePoll } from '@inertiajs/react';
import { useState } from 'react';

import { JobsActivityChart, StorageDistributionChart, type JobsActivity, type VolumeStorage } from '@/components/dashboard/charts';
import { JobStatusGrid, type JobGridItem } from '@/components/dashboard/job-status-grid';
import {
    SnapshotsCard,
    StorageCard,
    SuccessRateCard,
    type SnapshotStats,
    type StorageStats,
    type SuccessRateStats,
} from '@/components/dashboard/stat-cards';
import { JobLogsModal } from '@/components/job-logs-modal';
import { LatestJobs, type LatestJob } from '@/components/latest-jobs';
import { LazyPlaceholder } from '@/components/lazy-placeholder';
import { Header } from '@/components/ui/header';
import type { SelectOption } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { dashboard } from '@/routes';

/** The cards that change while the page is open are read again this often. */
const POLL_MS = 10000;

/** The charts are left out: a day's bars barely move between two reads. */
const POLLED = ['snapshots', 'storage', 'successRate', 'latestJobs', 'jobStatusGrid'];

/** Every card is a deferred prop: undefined until it has loaded. */
export interface Props {
    filters: { status: string };
    statusOptions: SelectOption[];
    snapshots?: SnapshotStats;
    storage?: StorageStats;
    successRate?: SuccessRateStats;
    jobsActivity?: JobsActivity;
    storageDistribution?: VolumeStorage[];
    latestJobs?: LatestJob[];
    jobStatusGrid?: JobGridItem[];
}

export default function Dashboard(props: Props) {
    const [status, setStatus] = useState(props.filters.status);
    const [logsJobId, setLogsJobId] = useState<string | null>(null);

    usePoll(POLL_MS, { only: POLLED });

    const filterJobs = (next: string) => {
        setStatus(next);
        router.get(dashboard.url(), next === 'all' ? {} : { status: next }, {
            only: ['latestJobs', 'filters'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title={__('Dashboard')} />
            <Header title={__('Dashboard')} separator />

            <div className="flex flex-col gap-6">
                <div className="grid gap-4 md:grid-cols-3">
                    <Deferred data="snapshots" fallback={<LazyPlaceholder type="stats" />}>
                        {props.snapshots && <SnapshotsCard stats={props.snapshots} />}
                    </Deferred>
                    <Deferred data="storage" fallback={<LazyPlaceholder type="stats" />}>
                        {props.storage && <StorageCard stats={props.storage} />}
                    </Deferred>
                    <Deferred data="successRate" fallback={<LazyPlaceholder type="stats" />}>
                        {props.successRate && <SuccessRateCard stats={props.successRate} />}
                    </Deferred>
                </div>

                <Deferred data="jobsActivity" fallback={<LazyPlaceholder type="chart" />}>
                    {props.jobsActivity && <JobsActivityChart activity={props.jobsActivity} />}
                </Deferred>

                <div className="grid items-start gap-6 lg:grid-cols-3">
                    <div className="h-full lg:col-span-2">
                        <Deferred data="latestJobs" fallback={<LazyPlaceholder type="list" />}>
                            {props.latestJobs && (
                                <LatestJobs
                                    jobs={props.latestJobs}
                                    status={status}
                                    statusOptions={props.statusOptions}
                                    onStatusChange={filterJobs}
                                    onViewLogs={setLogsJobId}
                                />
                            )}
                        </Deferred>
                    </div>
                    <div className="grid h-full grid-rows-2 gap-6">
                        <Deferred data="jobStatusGrid" fallback={<LazyPlaceholder type="stats" />}>
                            {props.jobStatusGrid && <JobStatusGrid jobs={props.jobStatusGrid} onViewLogs={setLogsJobId} />}
                        </Deferred>
                        <Deferred data="storageDistribution" fallback={<LazyPlaceholder type="chart" />}>
                            {props.storageDistribution && <StorageDistributionChart volumes={props.storageDistribution} />}
                        </Deferred>
                    </div>
                </div>
            </div>

            <JobLogsModal jobId={logsJobId} onClose={() => setLogsJobId(null)} />
        </>
    );
}

Dashboard.layout = AppLayout;
