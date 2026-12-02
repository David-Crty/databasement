import {
    ArchiveBoxIcon,
    CpuChipIcon,
    DocumentTextIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon,
    LockClosedIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline';
import { useCallback, useEffect, useState } from 'react';

import { show } from '@/actions/App/Http/Controllers/Web/BackupJob/BackupJobController';
import { CancelJobButton } from '@/components/cancel-job-button';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { JobStatusIndicator, type JobStatus } from '@/components/job-status-indicator';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { VolumeTypeBadge, type VolumeTypeValue } from '@/components/volume-type-icon';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/** While a job runs, its logs are read again this often. */
const REFRESH_MS = 5000;

export interface JobLogLine {
    time: string;
    date: string;
    level: string;
    state: string;
    running: boolean;
    command: string | null;
    message: string | null;
    output: { text: string; truncated: boolean }[];
    exitCode: number | null;
    duration: string | null;
    context: string | null;
}

/** BackupJobController@show (JobLogsResource). */
export interface JobLogs {
    id: string;
    status: JobStatus;
    kind: 'backup' | 'restore';
    snapshotId: string | null;
    databaseType: DatabaseTypeValue | null;
    title: string | null;
    restoreTarget: string | null;
    otherOrganization: string | null;
    heartbeat: { ageSeconds: number; warningSeconds: number; retryMinutes: number | null } | null;
    missingFile: { lastVerifiedAt: string | null; lastVerifiedAgo: string | null } | null;
    compression: { value: 'gzip' | 'zstd' | 'encrypted'; label: string } | null;
    volumes: { type: VolumeTypeValue; label: string }[];
    agentName: string | null;
    metadata: string | null;
    startedAt: string | null;
    duration: string | null;
    triggeredBy: string | null;
    logs: JobLogLine[];
    can: { cancel: boolean };
}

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
            className="backdrop-blur"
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

    const load = useCallback(() => {
        run({}, { onSuccess: setJob }).catch(() => setFailed(true));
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

            <div className="space-y-2 rounded-lg bg-base-200 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        {job.databaseType && <DatabaseTypeIcon type={job.databaseType} />}
                        <div className="min-w-0">
                            <div className="text-sm text-base-content/70">
                                {job.kind === 'backup' ? __('Backup') : __('Restore')}{' '}
                                {job.snapshotId && <div className="badge"># {job.snapshotId}</div>}
                            </div>
                            <div className="truncate font-semibold">{job.title}</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4">
                        <JobStatusIndicator status={job.status} />
                        {job.can.cancel && (
                            <CancelJobButton jobId={job.id} restoreTarget={job.restoreTarget} label={__('Cancel job')} onCancelled={onCancelled} />
                        )}
                        {job.metadata && (
                            <Button
                                label={__('Metadata')}
                                icon={DocumentTextIcon}
                                className={cn('btn-ghost btn-sm', showMetadata && 'btn-active')}
                                aria-expanded={showMetadata}
                                onClick={() => setShowMetadata((shown) => !shown)}
                            />
                        )}
                    </div>
                </div>

                {job.heartbeat && <CommandHeartbeat heartbeat={job.heartbeat} />}

                {job.missingFile && (
                    <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                        {__('Backup file is missing from volume')}
                        {job.missingFile.lastVerifiedAt && (
                            <span className="text-base-content/70">
                                {' '}
                                — {__('Last checked')} {job.missingFile.lastVerifiedAt} ({job.missingFile.lastVerifiedAgo})
                            </span>
                        )}
                    </Alert>
                )}

                {(job.compression || job.volumes.length > 0 || job.agentName) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                        {job.compression && (
                            <div className="badge gap-1.5 badge-outline">
                                {job.compression.value === 'encrypted' ? (
                                    <LockClosedIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                    <ArchiveBoxIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {job.compression.label}
                            </div>
                        )}
                        {job.volumes.map((volume, index) => (
                            <VolumeTypeBadge key={index} type={volume.type} label={volume.label} className="gap-1.5 badge-outline" />
                        ))}
                        {job.agentName && (
                            <div className="badge gap-1.5 badge-outline">
                                <CpuChipIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                {__('Agent')}: {job.agentName}
                            </div>
                        )}
                    </div>
                )}

                <div className="text-xs text-base-content/70 sm:text-sm">
                    {job.startedAt && (
                        <>
                            {__('Started')}: {job.startedAt}
                            {job.duration && (
                                <>
                                    <span className="hidden sm:inline"> | </span>
                                    <br className="sm:hidden" />
                                    {__('Duration')}: {job.duration}
                                </>
                            )}
                            <span className="hidden sm:inline"> | </span>
                            <br className="sm:hidden" />
                        </>
                    )}
                    {job.triggeredBy && (
                        <>
                            {__('By')}: {job.triggeredBy}
                        </>
                    )}
                </div>
            </div>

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
                <div className="py-8 text-center text-base-content/50">
                    <DocumentTextIcon className="mx-auto mb-2 h-12 w-12 opacity-50" aria-hidden="true" />
                    <div>{__('No logs available for this job.')}</div>
                </div>
            )}
        </div>
    );
}

/**
 * How long ago the running command reported, counted live between refreshes.
 */
function CommandHeartbeat({ heartbeat }: { heartbeat: NonNullable<JobLogs['heartbeat']> }) {
    const [renderedAt] = useState(() => Date.now());
    const [now, setNow] = useState(renderedAt);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(timer);
    }, []);

    const seconds = heartbeat.ageSeconds + Math.floor((now - renderedAt) / 1000);
    const format = new Intl.RelativeTimeFormat(document.documentElement.lang || undefined, { numeric: 'auto' });
    const ago = seconds < 60 ? format.format(-seconds, 'second') : format.format(-Math.floor(seconds / 60), 'minute');

    if (seconds < heartbeat.warningSeconds) {
        return (
            <div className="flex items-center gap-2 text-sm text-base-content/70">
                <span className="loading loading-xs loading-dots text-success" aria-hidden="true" />
                <span>
                    {__('Command running, last heartbeat')} {ago}
                </span>
            </div>
        );
    }

    return (
        <Alert icon={ExclamationTriangleIcon} className="alert-warning">
            <span>
                {__('Last heartbeat from the running command:')} {ago}. {__('The worker or agent running it may have stopped.')}
            </span>
            {heartbeat.retryMinutes !== null && (
                <span className="opacity-80">
                    {' '}
                    {__('This backup is retried automatically after :minutes minutes without a heartbeat.', { minutes: heartbeat.retryMinutes })}
                </span>
            )}
        </Alert>
    );
}

const BADGE_CLASS: Record<string, string> = {
    error: 'badge-error',
    warning: 'badge-warning',
    success: 'badge-success',
    command: 'badge-neutral',
};

const BORDER_CLASS: Record<string, string> = {
    error: 'border-l-error bg-error/5',
    warning: 'border-l-warning',
    success: 'border-l-success',
};

function LogRow({ log }: { log: JobLogLine }) {
    const isCommand = log.command !== null;
    const isError = log.state === 'error';
    const hasDetails = isCommand || log.context !== null || isError;
    const badge = (
        <span className={cn('badge badge-sm', BADGE_CLASS[log.level] ?? 'badge-info')}>{log.level.charAt(0).toUpperCase() + log.level.slice(1)}</span>
    );
    const heading = (
        <div className="flex w-full flex-col gap-1 sm:flex-row sm:items-center">
            <div className="flex flex-shrink-0 items-center gap-2 sm:w-36">
                <span className="font-mono text-xs whitespace-nowrap text-base-content/70 sm:text-sm">
                    {log.time}
                    <span className="text-base-content/50 sm:hidden"> · {log.date}</span>
                    <span className="hidden sm:inline"> {log.date}</span>
                </span>
                <span className="sm:hidden">{badge}</span>
            </div>
            <div className="ml-2 hidden w-24 flex-shrink-0 sm:block">
                <span className="inline-flex w-full">
                    {badge}
                    {log.running && <Spinner className="ml-1 loading-xs text-warning" />}
                </span>
            </div>
            <div className="min-w-0 flex-1 overflow-hidden pr-2 sm:pr-4">
                {isCommand ? (
                    <code className="block truncate rounded bg-neutral px-2 py-1 font-mono text-xs text-neutral-content">
                        <span className="text-success">$</span> {log.command}
                    </code>
                ) : (
                    <span className={cn('block truncate text-sm', isError && 'text-error')}>{log.message}</span>
                )}
            </div>
        </div>
    );

    return (
        <div className={cn('flex border-l-4', BORDER_CLASS[log.state] ?? 'border-l-info')}>
            {hasDetails ? (
                <details className="collapse-plus collapse flex-1 rounded-none border-none">
                    <summary className="collapse-title px-4 py-3">{heading}</summary>
                    <div className="collapse-content">
                        <LogDetails log={log} />
                    </div>
                </details>
            ) : (
                <div className="flex-1 px-4 py-3">{heading}</div>
            )}
        </div>
    );
}

function LogDetails({ log }: { log: JobLogLine }) {
    const isError = log.state === 'error';

    if (log.command !== null) {
        return (
            <div className="space-y-3 py-3">
                <div className="mockup-code max-h-64 overflow-auto text-sm">
                    <pre data-prefix="$">
                        <code>{log.command}</code>
                    </pre>
                    {log.output.map((line, index) =>
                        line.truncated ? (
                            <pre key={index} data-prefix="…">
                                <code className="text-warning">{line.text}</code>
                            </pre>
                        ) : (
                            <pre key={index} data-prefix=">">
                                <code className={cn(isError && 'text-error')}>{line.text}</code>
                            </pre>
                        ),
                    )}
                </div>
                {(log.running || log.exitCode !== null || log.duration !== null) && (
                    <div className="flex items-center gap-2">
                        {log.running ? (
                            <div className="badge gap-1 badge-sm badge-warning">
                                <Spinner className="loading-xs" />
                                {__('Running')}
                            </div>
                        ) : (
                            log.exitCode !== null && (
                                <>
                                    <span className="text-xs text-base-content/50">{__('Exit code')}:</span>
                                    <span className={cn('badge badge-sm', log.exitCode === 0 ? 'badge-success' : 'badge-error')}>{log.exitCode}</span>
                                </>
                            )
                        )}
                        {log.duration !== null && (
                            <>
                                <span className="text-xs text-base-content/50">{__('Duration')}:</span>
                                <span className="text-xs text-base-content/80">{log.duration}</span>
                            </>
                        )}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-3 py-3">
            <div>
                <div className="mb-1 text-xs text-base-content/50">{__('Message')}</div>
                <div className={cn('overflow-x-auto rounded bg-base-300 p-3 text-sm', isError && 'text-error')}>{log.message}</div>
            </div>
            {log.context !== null && (
                <div>
                    <div className="mb-1 text-xs text-base-content/50">{__('Context')}</div>
                    <div className="overflow-x-auto rounded bg-base-300 p-3 font-mono text-xs">
                        <pre className="text-base-content/80">{log.context}</pre>
                    </div>
                </div>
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
