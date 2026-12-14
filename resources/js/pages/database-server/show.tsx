import { Head } from '@inertiajs/react';
import { useState } from 'react';

import { type ConnectionStatus } from '@/components/database-server/connection-status';
import { useServerActions } from '@/components/database-server/server-actions';
import { BackupConfigurations } from '@/components/database-server/server-backup-configurations';
import { AgentCard, ConnectionCard, DumpCard } from '@/components/database-server/server-detail-cards';
import { ServerHeader } from '@/components/database-server/server-header';
import { ServerStats } from '@/components/database-server/server-stats';
import type { ServerDetails, ServerNotificationSummary } from '@/components/database-server/types';
import { JobLogsModal } from '@/components/job-logs-modal';
import { LatestJobs, type LatestJob } from '@/components/latest-jobs';
import { LazyPlaceholder } from '@/components/lazy-placeholder';
import type { SelectOption } from '@/components/ui/select';
import { usePartialQuery } from '@/hooks/use-partial-query';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';

export interface Props {
    server: ServerDetails;
    stats: { snapshotsCount: number; snapshotsSize: string | null; restoresCount: number; deleteSnapshotCount: number };
    notifications: ServerNotificationSummary;
    /** Deferred: the connection test runs after the page has loaded. */
    connection?: ConnectionStatus;
    /** Deferred. */
    latestJobs?: LatestJob[];
    jobFilters: { status: string; options: SelectOption[] };
    can: { backup: boolean; restore: boolean; adminer: boolean; update: boolean; delete: boolean };
}

export default function DatabaseServerShow({ server, stats, notifications, connection, latestJobs, jobFilters, can }: Props) {
    const actions = useServerActions();
    const [logsJobId, setLogsJobId] = useState<string | null>(null);
    const reloadJobs = usePartialQuery(['latestJobs', 'jobFilters']);
    const target = { ...server, deleteSnapshotCount: stats.deleteSnapshotCount };

    return (
        <>
            <Head title={__('Database Server')} />
            <ServerHeader server={server} target={target} connection={connection} can={can} actions={actions} />
            <ServerStats serverId={server.id} stats={stats} notifications={notifications} />

            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 lg:basis-2/3">
                    <BackupConfigurations server={server} canUpdate={can.update} />
                </div>

                <div className="flex flex-col gap-4 lg:w-1/3 lg:basis-1/3">
                    <ConnectionCard server={server} />
                    <DumpCard server={server} />
                    {server.agent && <AgentCard agent={server.agent} />}
                </div>
            </div>

            <div className="mt-6">
                {latestJobs === undefined ? (
                    <LazyPlaceholder type="list" />
                ) : (
                    <LatestJobs
                        jobs={latestJobs}
                        onViewLogs={setLogsJobId}
                        status={jobFilters.status}
                        statusOptions={jobFilters.options}
                        serverId={server.id}
                        onStatusChange={(status) => reloadJobs(status === 'all' ? {} : { jobStatus: status })}
                    />
                )}
            </div>

            <JobLogsModal jobId={logsJobId} onClose={() => setLogsJobId(null)} />

            {actions.dialogs}
        </>
    );
}

DatabaseServerShow.layout = AppLayout;
