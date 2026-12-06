import { JOB_STATUS_COLORS, jobStatusLabel, type JobStatus } from '@/components/job-status-indicator';
import { Card } from '@/components/ui/card';
import { Popover } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';

/** App\Http\Resources\Web\Dashboard\JobGridItemResource */
export interface JobGridItem {
    id: string;
    kind: 'backup' | 'restore';
    status: JobStatus;
    server: string;
    database: string;
    duration: string | null;
    createdAgo: string | null;
    createdAt: string | null;
}

const LEGEND: JobStatus[] = ['completed', 'failed', 'running', 'pending'];

/**
 * One square per job of the last 30 days, newest first; hovering shows what
 * it was, clicking opens its logs.
 */
export function JobStatusGrid({ jobs, onViewLogs }: { jobs: JobGridItem[]; onViewLogs: (jobId: string) => void }) {
    return (
        <Card title={__('Jobs Status')} subtitle={__(':count jobs in the last 30 days', { count: jobs.length })}>
            {jobs.length === 0 ? (
                <EmptyState title={__('No jobs yet.')} />
            ) : (
                <>
                    <div className="grid max-h-48 gap-1 overflow-y-auto" style={{ gridTemplateColumns: 'repeat(auto-fill, 14px)' }}>
                        {jobs.map((job) => (
                            <Popover
                                key={job.id}
                                label={[heading(job), details(job)].join(' | ')}
                                trigger={null}
                                triggerClassName={cn(
                                    'h-3.5 w-3.5 cursor-pointer rounded-sm transition-opacity hover:opacity-75',
                                    JOB_STATUS_COLORS[job.status].fill,
                                )}
                                placement="top"
                                className="px-3 py-2 text-xs whitespace-nowrap"
                                onClick={() => onViewLogs(job.id)}
                            >
                                <div className="font-semibold">{heading(job)}</div>
                                <div className="text-base-content/70">{details(job)}</div>
                                {job.createdAgo && (
                                    <div className="text-base-content/50">
                                        {job.createdAgo} | {job.createdAt}
                                    </div>
                                )}
                            </Popover>
                        ))}
                    </div>

                    <div className="flex items-center gap-3 pt-5 text-xs text-base-content/70">
                        {LEGEND.map((status) => (
                            <span key={status} className="flex items-center gap-1">
                                <span className={cn('inline-block h-2.5 w-2.5 rounded-sm', JOB_STATUS_COLORS[status].fill)} />{' '}
                                {jobStatusLabel(status)}
                            </span>
                        ))}
                    </div>
                </>
            )}
        </Card>
    );
}

function heading(job: JobGridItem): string {
    return job.database ? `${job.server} | ${job.database}` : job.server;
}

function details(job: JobGridItem): string {
    return [job.kind === 'backup' ? __('Backup') : __('Restore'), jobStatusLabel(job.status), job.duration].filter(Boolean).join(' | ');
}
