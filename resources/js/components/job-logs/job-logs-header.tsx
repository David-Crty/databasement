import { ArchiveBoxIcon, CpuChipIcon, DocumentTextIcon, ExclamationTriangleIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';

import { CancelJobButton } from '@/components/cancel-job-button';
import { DatabaseTypeIcon } from '@/components/database-type-icon';
import { JobStatusIndicator } from '@/components/job-status-indicator';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { VolumeTypeBadge } from '@/components/volume-type-icon';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import type { JobLogs } from './types';
import { Badge } from '@/components/ui/badge';

interface JobLogsHeaderProps {
    job: JobLogs;
    showMetadata: boolean;
    onToggleMetadata: () => void;
    onCancelled: () => void;
}

/**
 * What the job is: its type, title and status, the cancel and metadata
 * buttons, the running command's heartbeat, where it stores, and when it ran.
 */
export function JobLogsHeader({ job, showMetadata, onToggleMetadata, onCancelled }: JobLogsHeaderProps) {
    return (
        <div className="space-y-2 rounded-lg bg-base-200 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    {job.databaseType && <DatabaseTypeIcon type={job.databaseType} />}
                    <div className="min-w-0">
                        <div className="text-sm text-base-content/70">
                            {job.kind === 'backup' ? __('Backup') : __('Restore')}{' '}
                            {job.snapshotId && <Badge className="badge-ghost"># {job.snapshotId}</Badge>}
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
                            onClick={onToggleMetadata}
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
                        <Badge
                            value={job.compression.label}
                            icon={job.compression.value === 'encrypted' ? LockClosedIcon : ArchiveBoxIcon}
                            className="badge-ghost"
                        />
                    )}
                    {job.volumes.map((volume, index) => (
                        <VolumeTypeBadge key={index} type={volume.type} label={volume.label} />
                    ))}
                    {job.agentName && (
                        <Badge icon={CpuChipIcon} className="badge-ghost">
                            {__('Agent')}: {job.agentName}
                        </Badge>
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
    );
}

/**
 * How long ago the running command reported, counted live between refreshes.
 */
function CommandHeartbeat({ heartbeat }: { heartbeat: NonNullable<JobLogs['heartbeat']> }) {
    // Seconds since this heartbeat was read; a refresh brings a new one, counted from zero.
    const [elapsed, setElapsed] = useState({ heartbeat, seconds: 0 });

    useEffect(() => {
        const receivedAt = Date.now();
        const timer = window.setInterval(() => setElapsed({ heartbeat, seconds: Math.floor((Date.now() - receivedAt) / 1000) }), 1000);

        return () => window.clearInterval(timer);
    }, [heartbeat]);

    const seconds = heartbeat.ageSeconds + (elapsed.heartbeat === heartbeat ? elapsed.seconds : 0);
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
