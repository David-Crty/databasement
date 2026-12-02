import { useState, type FocusEvent, type MouseEvent } from 'react';

import { jobStatusLabel, type JobStatus } from '@/components/job-status-indicator';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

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

const COLORS: Record<JobStatus, string> = {
    completed: 'bg-success',
    failed: 'bg-error',
    running: 'bg-warning',
    cancelled: 'bg-neutral',
    pending: 'bg-info',
};

const LEGEND: JobStatus[] = ['completed', 'failed', 'running', 'pending'];

/**
 * One square per job of the last 30 days, newest first; hovering shows what
 * it was, clicking opens its logs.
 */
export function JobStatusGrid({ jobs, onViewLogs }: { jobs: JobGridItem[]; onViewLogs: (jobId: string) => void }) {
    const [hovered, setHovered] = useState<{ job: JobGridItem; x: number; y: number } | null>(null);

    const show = (job: JobGridItem) => (event: MouseEvent<HTMLButtonElement> | FocusEvent<HTMLButtonElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();

        setHovered({ job, x: rect.left + rect.width / 2, y: rect.top });
    };

    return (
        <Card title={__('Jobs Status')} subtitle={__(':count jobs in the last 30 days', { count: jobs.length })}>
            {jobs.length === 0 ? (
                <div className="py-4 text-center text-sm text-base-content/50">{__('No jobs yet.')}</div>
            ) : (
                <>
                    <div
                        className="grid max-h-48 gap-1 overflow-y-auto"
                        style={{ gridTemplateColumns: 'repeat(auto-fill, 14px)' }}
                        onMouseLeave={() => setHovered(null)}
                    >
                        {jobs.map((job) => (
                            <button
                                key={job.id}
                                type="button"
                                aria-label={[heading(job), details(job)].join(' | ')}
                                className={cn('h-3.5 w-3.5 cursor-pointer rounded-sm transition-opacity hover:opacity-75', COLORS[job.status])}
                                onMouseEnter={show(job)}
                                onFocus={show(job)}
                                onBlur={() => setHovered(null)}
                                onClick={() => onViewLogs(job.id)}
                            />
                        ))}
                    </div>

                    {hovered && (
                        <div
                            role="tooltip"
                            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg bg-base-300 px-3 py-2 text-xs whitespace-nowrap text-base-content shadow-lg"
                            style={{ left: hovered.x, top: hovered.y - 6 }}
                        >
                            <div className="font-semibold">{heading(hovered.job)}</div>
                            <div className="text-base-content/70">{details(hovered.job)}</div>
                            {hovered.job.createdAgo && (
                                <div className="text-base-content/50">
                                    {hovered.job.createdAgo} | {hovered.job.createdAt}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="flex items-center gap-3 pt-5 text-xs text-base-content/70">
                        {LEGEND.map((status) => (
                            <span key={status} className="flex items-center gap-1">
                                <span className={cn('inline-block h-2.5 w-2.5 rounded-sm', COLORS[status])} /> {jobStatusLabel(status)}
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
