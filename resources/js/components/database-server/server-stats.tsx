import {
    ArchiveBoxIcon,
    ArrowRightIcon,
    ArrowUturnLeftIcon,
    BellAlertIcon,
    BellSlashIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';

import { DiskIcon } from '@/components/database-server/backup-icons';
import type { NotificationTriggerValue } from '@/components/database-server/notification-indicator';
import { NotificationChannelTypeIcon } from '@/components/notification-channel-type-icon';
import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { index as restores } from '@/routes/restores';
import { index as snapshots } from '@/routes/snapshots';

import type { ServerNotificationSummary } from './types';
import { Badge } from '@/components/ui/badge';

const TRIGGER_LOOK: Record<NotificationTriggerValue, { icon: IconComponent; figure: string; status: string | null }> = {
    all: { icon: BellAlertIcon, figure: 'text-success', status: 'status-success' },
    success: { icon: CheckCircleIcon, figure: 'text-info', status: 'status-info' },
    failure: { icon: ExclamationTriangleIcon, figure: 'text-warning', status: 'status-warning' },
    none: { icon: BellSlashIcon, figure: 'text-base-content/40', status: null },
};

interface ServerStatsProps {
    serverId: string;
    stats: { snapshotsCount: number; snapshotsSize: string | null; restoresCount: number };
    notifications: ServerNotificationSummary;
}

/**
 * The row of figures on a server's page: its snapshots and restores (each a
 * link to the filtered list) and what it notifies on.
 */
export function ServerStats({ serverId, stats, notifications }: ServerStatsProps) {
    return (
        <div className="stats mb-6 w-full stats-vertical border border-base-200 bg-base-100 shadow-sm lg:stats-horizontal">
            <Link
                href={snapshots.url({ query: { serverFilter: serverId } })}
                className="group stat cursor-pointer transition-colors hover:bg-base-200"
            >
                <div className="stat-figure text-info transition-transform group-hover:scale-110">
                    <ArchiveBoxIcon className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="stat-title group-hover:text-base-content">{__('Snapshots')}</div>
                <div className="stat-value flex items-baseline gap-2 font-mono transition-colors group-hover:text-info">
                    {stats.snapshotsCount}
                    {stats.snapshotsSize && (
                        <span className="inline-flex items-center gap-1 text-sm font-normal whitespace-nowrap text-base-content/60">
                            <DiskIcon className="h-3.5 w-3.5" />
                            {stats.snapshotsSize}
                        </span>
                    )}
                </div>
                <ViewAll className="group-hover:text-info" />
            </Link>

            <Link
                href={restores.url({ query: { targetServerFilter: serverId } })}
                className="group stat cursor-pointer transition-colors hover:bg-base-200"
            >
                <div className="stat-figure text-warning transition-transform group-hover:scale-110">
                    <ArrowUturnLeftIcon className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="stat-title group-hover:text-base-content">{__('Restores')}</div>
                <div className="stat-value font-mono transition-colors group-hover:text-warning">{stats.restoresCount}</div>
                <ViewAll className="group-hover:text-warning" />
            </Link>

            <NotificationsStat notifications={notifications} />
        </div>
    );
}

function ViewAll({ className }: { className: string }) {
    return (
        <div className={cn('stat-desc inline-flex items-center gap-1', className)}>
            {__('Click to view all')}
            <ArrowRightIcon className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </div>
    );
}

function NotificationsStat({ notifications }: { notifications: ServerNotificationSummary }) {
    const look = TRIGGER_LOOK[notifications.trigger];
    const Icon = look.icon;

    return (
        <div className="stat">
            <div className={cn('stat-figure', look.figure)}>
                <Icon className="h-8 w-8" aria-hidden="true" />
            </div>
            <div className="stat-title">{__('Notifications')}</div>
            <div className="stat-value flex items-center gap-2 text-lg!">
                {look.status && <span className={cn('status', look.status)} />}
                {notifications.label}
            </div>
            <div className="stat-desc mt-1">
                {notifications.trigger === 'none' ? (
                    <span className="opacity-60">{__('No alerts')}</span>
                ) : notifications.channels.length === 0 ? (
                    <span className="inline-flex items-center gap-1 text-warning">
                        <ExclamationTriangleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {notifications.selection === 'all' ? __('No channels configured') : __('No channels selected')}
                    </span>
                ) : (
                    <div className="flex flex-wrap gap-1">
                        {notifications.channels.map((channel, position) => (
                            <Badge key={position} className="badge-ghost" title={channel.typeLabel}>
                                <NotificationChannelTypeIcon type={channel.type} className="h-3.5 w-3.5" />
                                <span className="normal-case">{channel.name}</span>
                            </Badge>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
