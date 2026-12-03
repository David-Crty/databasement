import { CheckCircleIcon, ClockIcon, ExclamationTriangleIcon, NoSymbolIcon, XCircleIcon } from '@heroicons/react/24/outline';

import type { IconComponent } from '@/components/ui/icon';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

/** A job's status, or what a row shows instead (a snapshot being deleted, a skipped or never-run schedule). */
export type DisplayStatus = JobStatus | 'deleting' | 'skipped' | 'never';

/**
 * The colour of each job status: its badge, a filled square, and the daisyUI
 * variable a chart resolves.
 */
export const JOB_STATUS_COLORS: Record<JobStatus, { badge: string; fill: string; variable: string }> = {
    completed: { badge: 'badge-success', fill: 'bg-success', variable: '--color-success' },
    failed: { badge: 'badge-error', fill: 'bg-error', variable: '--color-error' },
    cancelled: { badge: 'badge-neutral', fill: 'bg-neutral', variable: '--color-neutral' },
    running: { badge: 'badge-warning', fill: 'bg-warning', variable: '--color-warning' },
    pending: { badge: 'badge-info', fill: 'bg-info', variable: '--color-info' },
};

interface Look {
    className: string;
    label: string;
    icon?: IconComponent;
    spinner?: boolean;
}

function look(status: DisplayStatus): Look {
    switch (status) {
        case 'completed':
            return { className: JOB_STATUS_COLORS.completed.badge, label: __('Completed'), icon: CheckCircleIcon };
        case 'failed':
            return { className: JOB_STATUS_COLORS.failed.badge, label: __('Failed'), icon: XCircleIcon };
        case 'cancelled':
            return { className: JOB_STATUS_COLORS.cancelled.badge, label: __('Cancelled'), icon: NoSymbolIcon };
        case 'running':
            return { className: JOB_STATUS_COLORS.running.badge, label: __('Running'), spinner: true };
        case 'deleting':
            return { className: 'badge-error', label: __('Deleting'), spinner: true };
        case 'skipped':
            return { className: 'badge-warning', label: __('Skipped'), icon: ExclamationTriangleIcon };
        case 'never':
            return { className: 'badge-ghost', label: __('Never run'), icon: ClockIcon };
        default:
            return { className: JOB_STATUS_COLORS.pending.badge, label: __('Pending'), icon: ClockIcon };
    }
}

/**
 * The name of a status, as its badge shows it.
 */
export function jobStatusLabel(status: DisplayStatus): string {
    return look(status).label;
}

/**
 * The badge of a job status, as every job list shows it.
 */
export function JobStatusIndicator({ status, label, className }: { status: DisplayStatus; label?: string; className?: string }) {
    const { className: badgeClass, label: defaultLabel, icon: Icon, spinner } = look(status);

    return (
        <div className={cn('badge h-auto py-1 text-center badge-sm whitespace-normal', badgeClass, spinner && 'gap-1', className)}>
            {spinner ? <Spinner className="loading-xs shrink-0" /> : Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            {label ?? defaultLabel}
        </div>
    );
}

/**
 * The status column of a job list: the badge, and for a running job how long
 * it has been running.
 */
export function JobStatusCell({ status, runningFor }: { status: DisplayStatus; runningFor?: string | null }) {
    return (
        <>
            <JobStatusIndicator status={status} />
            {status === 'running' && runningFor && <div className="mt-1 font-mono text-xs text-warning">{runningFor}</div>}
        </>
    );
}
