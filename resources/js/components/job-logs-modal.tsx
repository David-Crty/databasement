import { DocumentTextIcon, InformationCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useCallback, useEffect, useRef, useState } from 'react';

import { show } from '@/actions/App/Http/Controllers/Web/BackupJob/BackupJobController';
import { JobLogsHeader } from '@/components/job-logs/job-logs-header';
import { LogRow } from '@/components/job-logs/log-row';
import type { JobLogs } from '@/components/job-logs/types';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';

export type { JobLogLine, JobLogs } from '@/components/job-logs/types';

/** While a job runs, its logs are read again this often. */
const REFRESH_MS = 5000;

/**
 * The logs of a backup or restore job, read from `backup-jobs/{id}` so any
 * page can open it: pass the job id to open, null to close. A job in
 * progress is read again every few seconds.
 */
export function JobLogsModal({ jobId, onClose }: { jobId: string | null; onClose: () => void }) {
    return (
        <Modal
            open={jobId !== null}
            onClose={onClose}
            title={__('Job Logs')}
            boxClassName="w-11/12 max-w-6xl"
            actions={<Button label={__('Close')} onClick={onClose} />}
        >
            {jobId !== null && <JobLogsLoader key={jobId} jobId={jobId} />}
        </Modal>
    );
}

function JobLogsLoader({ jobId }: { jobId: string }) {
    const { run } = useJsonAction<Record<string, never>, JobLogs>(show(jobId));
    const [job, setJob] = useState<JobLogs | null>(null);
    const [failed, setFailed] = useState(false);
    const latest = useRef(0);

    const load = useCallback(() => {
        const request = ++latest.current;

        run(
            {},
            {
                onSuccess: (result) => {
                    if (request === latest.current) {
                        setJob(result);
                        setFailed(false);
                    }
                },
            },
        ).catch(() => request === latest.current && setFailed(true));
        // `run` is rebuilt each render; the job id (the key) does not change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(load, [load]);

    const inProgress = job?.status === 'pending' || job?.status === 'running';

    useEffect(() => {
        if (!inProgress) {
            return;
        }

        const timer = window.setInterval(load, REFRESH_MS);

        return () => window.clearInterval(timer);
    }, [inProgress, load]);

    if (failed) {
        return <Alert icon={XCircleIcon} className="alert-error" title={__('Job not found: :id', { id: jobId })} />;
    }

    if (!job) {
        return (
            <div className="flex justify-center py-8">
                <Spinner className="loading-md" />
            </div>
        );
    }

    return <JobLogsContent job={job} onCancelled={load} />;
}

function JobLogsContent({ job, onCancelled }: { job: JobLogs; onCancelled: () => void }) {
    const [showMetadata, setShowMetadata] = useState(false);

    return (
        <div className="space-y-4">
            {job.otherOrganization && (
                <Alert icon={InformationCircleIcon} className="alert-warning">
                    {__('This job belongs to a different organization:')} <span className="font-semibold">{job.otherOrganization}</span>
                </Alert>
            )}

            <JobLogsHeader
                job={job}
                showMetadata={showMetadata}
                onToggleMetadata={() => setShowMetadata((shown) => !shown)}
                onCancelled={onCancelled}
            />

            {job.metadata && showMetadata && (
                <div className="rounded-lg bg-base-300 p-4">
                    <pre className="overflow-x-auto font-mono text-xs whitespace-pre-wrap">{job.metadata}</pre>
                </div>
            )}

            {job.logs.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-base-300">
                    <div className="hidden border-b border-base-300 bg-base-200 text-sm font-semibold sm:flex">
                        <div className="w-36 flex-shrink-0 px-4 py-3">{__('Date')}</div>
                        <div className="w-24 flex-shrink-0 py-3 text-center">{__('Type')}</div>
                        <div className="flex-1 px-4 py-3">{__('Message')}</div>
                    </div>
                    <div className="max-h-[60vh] divide-y divide-base-300 overflow-y-auto">
                        {job.logs.map((log, index) => (
                            <LogRow key={index} log={log} />
                        ))}
                    </div>
                </div>
            ) : (
                <EmptyState icon={DocumentTextIcon} title={__('No logs available for this job.')} />
            )}
        </div>
    );
}

/**
 * The "view logs" button of a job row; dimmed and disabled for a row without
 * a job.
 */
export function ViewLogsButton({ jobId, onView }: { jobId: string | null; onView: (jobId: string) => void }) {
    return (
        <Button
            icon={DocumentTextIcon}
            tooltip={__('View Logs')}
            className={cn('btn-ghost btn-sm', !jobId && 'opacity-30')}
            disabled={!jobId}
            onClick={() => jobId && onView(jobId)}
        />
    );
}
