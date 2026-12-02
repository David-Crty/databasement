import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';
import { useState } from 'react';

import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { JobLogsModal, ViewLogsButton } from '@/components/job-logs-modal';
import { JobStatusIndicator, type JobStatus } from '@/components/job-status-indicator';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select, type SelectOption } from '@/components/ui/select';
import { __ } from '@/lib/i18n';
import { show as showServer } from '@/routes/database-servers';
import { index as restores } from '@/routes/restores';
import { index as snapshots } from '@/routes/snapshots';

/** `LatestJobResource`. */
export interface LatestJob {
    id: string;
    kind: 'backup' | 'restore' | null;
    server: { id: string; name: string } | null;
    databaseType: DatabaseTypeValue | null;
    databaseName: string | null;
    status: JobStatus;
    createdAgo: string | null;
}

interface LatestJobsProps {
    /** Undefined while the deferred prop loads. */
    jobs: LatestJob[] | undefined;
    status: string;
    statusOptions: SelectOption[];
    onStatusChange: (status: string) => void;
    /** On a server's page: its name is not a link, and "view all" is filtered on it. */
    serverId?: string;
}

/**
 * The "Latest Jobs" card: the last backups and restores, running ones first,
 * filtered by status, each with its logs.
 */
export function LatestJobs({ jobs, status, statusOptions, onStatusChange, serverId }: LatestJobsProps) {
    const [logsJobId, setLogsJobId] = useState<string | null>(null);

    if (jobs === undefined) {
        return <LatestJobsSkeleton />;
    }

    return (
        <Card
            shadow
            className="flex h-full flex-col"
            title={
                <div className="flex w-full items-center justify-between">
                    <span>{__('Latest Jobs')}</span>
                    <Select
                        aria-label={__('Status')}
                        options={statusOptions}
                        value={status}
                        onChange={(event) => onStatusChange(event.target.value)}
                        selectClassName="select-sm w-32"
                    />
                </div>
            }
        >
            {jobs.length === 0 ? (
                <div className="py-8 text-center text-base-content/50">{status !== 'all' ? __('No jobs with this status.') : __('No jobs yet.')}</div>
            ) : (
                <>
                    <div className="space-y-2">
                        {jobs.map((job) => (
                            <JobLine key={job.id} job={job} linkServer={!serverId} onViewLogs={setLogsJobId} />
                        ))}
                    </div>

                    <div className="mt-4 border-t border-base-200 pt-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                href={snapshots.url(serverId ? { query: { serverFilter: serverId } } : undefined)}
                                className="flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                                {__('View all snapshots')}
                                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                                href={restores.url(serverId ? { query: { targetServerFilter: serverId } } : undefined)}
                                className="flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                                {__('View all restores')}
                                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </>
            )}

            <JobLogsModal jobId={logsJobId} onClose={() => setLogsJobId(null)} />
        </Card>
    );
}

function JobLine({ job, linkServer, onViewLogs }: { job: LatestJob; linkServer: boolean; onViewLogs: (jobId: string) => void }) {
    const typeIcon = (className: string) => job.databaseType && <DatabaseTypeIcon type={job.databaseType} className={className} />;

    return (
        <div className="border-b border-base-200 py-2 last:border-0">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex min-w-0 items-center gap-2 sm:flex-1 sm:gap-3">
                    {job.kind === 'backup' && <Badge value={__('Backup')} className="shrink-0 badge-sm badge-primary" />}
                    {job.kind === 'restore' && <Badge value={__('Restore')} className="shrink-0 badge-sm badge-secondary" />}

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                        {typeIcon('hidden h-4 w-4 sm:block')}
                        {job.server &&
                            (linkServer ? (
                                <Link
                                    href={showServer.url(job.server.id)}
                                    className="truncate text-sm font-medium hover:text-primary hover:underline"
                                >
                                    {job.server.name}
                                </Link>
                            ) : (
                                <span className="truncate text-sm font-medium">{job.server.name}</span>
                            ))}
                        <span className="hidden truncate text-xs text-base-content/50 sm:inline">{job.databaseName}</span>
                    </div>

                    <div className="shrink-0">
                        <JobStatusIndicator status={job.status} />
                    </div>
                </div>

                <div className="flex items-center gap-2 text-base-content/70 sm:hidden">
                    {typeIcon('h-4 w-4')}
                    <span className="flex-1 truncate text-xs">{job.databaseName}</span>
                    <span className="shrink-0 text-xs text-base-content/50">{job.createdAgo}</span>
                    <ViewLogsButton jobId={job.id} onView={onViewLogs} />
                </div>

                <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <div className="w-16 text-right text-xs text-base-content/50">{job.createdAgo}</div>
                    <ViewLogsButton jobId={job.id} onView={onViewLogs} />
                </div>
            </div>
        </div>
    );
}

function LatestJobsSkeleton() {
    return (
        <Card>
            <div className="mb-4 h-5 w-28 skeleton" />
            <div className="space-y-3">
                {[0, 1, 2, 3, 4].map((line) => (
                    <div key={line} className="flex items-center gap-3">
                        <div className="h-5 w-16 skeleton" />
                        <div className="h-5 flex-1 skeleton" />
                        <div className="h-5 w-20 skeleton" />
                    </div>
                ))}
            </div>
        </Card>
    );
}
