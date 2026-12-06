import { ArrowRightIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';

import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { JobStatusIndicator, type JobStatus } from '@/components/job-status-indicator';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, type SelectOption } from '@/components/ui/select';
import { __ } from '@/lib/i18n';
import { show as showServer } from '@/routes/database-servers';
import { index as restoresIndex } from '@/routes/restores';
import { index as snapshotsIndex } from '@/routes/snapshots';
import { EmptyState } from '@/components/ui/empty-state';

/** App\Http\Resources\Web\BackupJob\LatestJobResource */
export interface LatestJob {
    id: string;
    kind: 'backup' | 'restore' | null;
    status: JobStatus;
    databaseType: DatabaseTypeValue | null;
    server: { id: string; name: string } | null;
    databaseName: string | null;
    createdAgo: string | null;
}

interface LatestJobsProps {
    jobs: LatestJob[];
    /** The status filter: a job status, or `all`. */
    status: string;
    statusOptions: SelectOption[];
    onStatusChange: (status: string) => void;
    onViewLogs: (jobId: string) => void;
    /** On a server's page: the server names are not links, and "view all" filters on it. */
    serverId?: string;
}

/**
 * The "Latest Jobs" card: the last backups and restores, running ones first,
 * filtered by status.
 */
export function LatestJobs({ jobs, status, statusOptions, onStatusChange, onViewLogs, serverId }: LatestJobsProps) {
    return (
        <Card
            shadow
            className="flex h-full flex-col"
            title={__('Latest Jobs')}
            menu={
                <Select
                    options={statusOptions}
                    value={status}
                    onChange={(event) => onStatusChange(event.target.value)}
                    aria-label={__('Status')}
                    selectClassName="select-sm w-32"
                />
            }
        >
            {jobs.length === 0 ? (
                <EmptyState title={status !== 'all' ? __('No jobs with this status.') : __('No jobs yet.')} />
            ) : (
                <>
                    <ul className="space-y-2">
                        {jobs.map((job) => (
                            <LatestJobRow key={job.id} job={job} linkServer={serverId === undefined} onViewLogs={onViewLogs} />
                        ))}
                    </ul>

                    <div className="mt-4 border-t border-base-200 pt-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                href={snapshotsIndex.url(serverId ? { query: { serverFilter: serverId } } : undefined)}
                                className="flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                                {__('View all snapshots')}
                                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                                href={restoresIndex.url(serverId ? { query: { targetServerFilter: serverId } } : undefined)}
                                className="flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                                {__('View all restores')}
                                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </>
            )}
        </Card>
    );
}

function LatestJobRow({ job, linkServer, onViewLogs }: { job: LatestJob; linkServer: boolean; onViewLogs: (jobId: string) => void }) {
    const icon = (className: string) => job.databaseType && <DatabaseTypeIcon type={job.databaseType} className={className} />;
    const logsButton = (className: string) => (
        <Button icon={DocumentTextIcon} tooltip={__('View Logs')} className={className} onClick={() => onViewLogs(job.id)} />
    );

    return (
        <li className="border-b border-base-200 py-2 last:border-0">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex min-w-0 items-center gap-2 sm:flex-1 sm:gap-3">
                    {job.kind === 'backup' && <Badge value={__('Backup')} className="shrink-0 badge-primary" />}
                    {job.kind === 'restore' && <Badge value={__('Restore')} className="shrink-0 badge-secondary" />}

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                        {icon('hidden h-4 w-4 shrink-0 sm:block')}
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
                    {icon('h-4 w-4 shrink-0')}
                    <span className="flex-1 truncate text-xs">{job.databaseName}</span>
                    <span className="shrink-0 text-xs text-base-content/50">{job.createdAgo}</span>
                    {logsButton('shrink-0 btn-ghost btn-xs')}
                </div>

                <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <div className="w-16 text-right text-xs text-base-content/50">{job.createdAgo}</div>
                    {logsButton('btn-ghost btn-xs')}
                </div>
            </div>
        </li>
    );
}
