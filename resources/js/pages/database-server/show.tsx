import {
    AdjustmentsHorizontalIcon,
    ArchiveBoxIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUturnLeftIcon,
    BellAlertIcon,
    BellSlashIcon,
    CheckCircleIcon,
    CircleStackIcon,
    ClockIcon,
    CommandLineIcon,
    CpuChipIcon,
    CubeIcon,
    DocumentIcon,
    DocumentTextIcon,
    ExclamationTriangleIcon,
    IdentificationIcon,
    KeyIcon,
    LockClosedIcon,
    NoSymbolIcon,
    PencilIcon,
    PlusIcon,
    ServerStackIcon,
    ShieldCheckIcon,
    SignalIcon,
    SignalSlashIcon,
    TableCellsIcon,
    TrashIcon,
    WifiIcon,
} from '@heroicons/react/24/outline';
import { Head, Link, router } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

import { AgentStatusIndicator, type AgentStatus } from '@/components/agent-status-indicator';
import { CopyButton } from '@/components/copy-button';
import type { BackupConfiguration } from '@/components/database-server/backup-configuration';
import { BackupIcon, DiskIcon } from '@/components/database-server/backup-icons';
import { ConnectionStatusDot, type ConnectionStatus } from '@/components/database-server/connection-status';
import type { NotificationTriggerValue } from '@/components/database-server/notification-indicator';
import { useServerActions } from '@/components/database-server/server-actions';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { JobLogsModal } from '@/components/job-logs-modal';
import { LatestJobs, type LatestJob } from '@/components/latest-jobs';
import { LazyPlaceholder } from '@/components/lazy-placeholder';
import { NotificationChannelTypeIcon, type NotificationChannelTypeValue } from '@/components/notification-channel-type-icon';
import { RestoreIcon } from '@/components/restore/restore-icons';
import { Button } from '@/components/ui/button';
import type { IconComponent } from '@/components/ui/icon';
import type { SelectOption } from '@/components/ui/select';
import { VOLUME_TYPE_ICONS } from '@/components/volume-type-icon';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/cn';
import { __, trans_choice } from '@/lib/i18n';
import { edit, index, show } from '@/routes/database-servers';
import { index as restores } from '@/routes/restores';
import { index as snapshots } from '@/routes/snapshots';

export interface ServerDetails {
    id: string;
    name: string;
    description: string | null;
    type: DatabaseTypeValue;
    typeLabel: string;
    host: string;
    port: number;
    username: string | null;
    hasPassword: boolean;
    databaseFiles: string[];
    ssl: boolean | null;
    authSource: string | null;
    dumpFormat: string | null;
    dumpFlags: string | null;
    ssh: string | null;
    agent: { name: string; online: boolean; status: AgentStatus; lastHeartbeatAgo: string | null } | null;
    backupsEnabled: boolean;
    backups: BackupConfiguration[];
}

export interface Props {
    server: ServerDetails;
    stats: { snapshotsCount: number; snapshotsSize: string | null; restoresCount: number; deleteSnapshotCount: number };
    notifications: {
        trigger: NotificationTriggerValue;
        label: string;
        selection: 'all' | 'selected';
        channels: { name: string; type: NotificationChannelTypeValue; typeLabel: string }[];
    };
    /** Deferred: the connection test runs after the page has loaded. */
    connection?: ConnectionStatus;
    /** Deferred. */
    latestJobs?: LatestJob[];
    jobFilters: { status: string; options: SelectOption[] };
    can: { backup: boolean; restore: boolean; adminer: boolean; update: boolean; delete: boolean };
}

const TRIGGER_LOOK: Record<NotificationTriggerValue, { icon: IconComponent; figure: string; status: string | null }> = {
    all: { icon: BellAlertIcon, figure: 'text-success', status: 'status-success' },
    success: { icon: CheckCircleIcon, figure: 'text-info', status: 'status-info' },
    failure: { icon: ExclamationTriangleIcon, figure: 'text-warning', status: 'status-warning' },
    none: { icon: BellSlashIcon, figure: 'text-base-content/40', status: null },
};

export default function DatabaseServerShow({ server, stats, notifications, connection, latestJobs, jobFilters, can }: Props) {
    const actions = useServerActions();
    const [logsJobId, setLogsJobId] = useState<string | null>(null);
    const target = { ...server, deleteSnapshotCount: stats.deleteSnapshotCount };

    return (
        <>
            <Head title={__('Database Server')} />

            <div className="card mb-6 bg-base-100 shadow-sm card-border">
                <div className="card-body p-5 sm:p-6">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-4">
                            <div className="relative shrink-0">
                                <div className="avatar avatar-placeholder">
                                    <div className="h-14 w-14 rounded-box bg-base-200">
                                        <DatabaseTypeIcon type={server.type} className="h-9 w-9 text-base-content" />
                                    </div>
                                </div>
                                <div className="absolute -top-1 -right-1">
                                    <ConnectionStatusDot status={connection} />
                                </div>
                            </div>
                            <div className="min-w-0 flex-1">
                                <h1 className="text-xl leading-tight font-semibold">{server.name}</h1>
                                {server.description && <p className="mt-1 line-clamp-2 text-sm leading-relaxed opacity-60">{server.description}</p>}

                                <div className="mt-1.5 flex items-center gap-1 text-xs text-base-content/50">
                                    <span className="opacity-70">{__('ID')}</span>
                                    <code className="font-mono break-all">{server.id}</code>
                                    <CopyButton text={server.id} label={__('Copy ID')} iconOnly className="btn-circle shrink-0" />
                                </div>

                                <ServerBadges server={server} />
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <Button label={__('Back')} icon={ArrowLeftIcon} href={index.url()} className="btn-ghost btn-sm" />
                            {can.adminer && (
                                <Button
                                    label={__('Browse')}
                                    icon={TableCellsIcon}
                                    className="btn-outline btn-accent btn-sm"
                                    onClick={() => actions.browse(target)}
                                />
                            )}
                            {can.backup && (
                                <Button
                                    label={__('Backup now')}
                                    icon={BackupIcon}
                                    loading={actions.backingUp === server.id}
                                    className="btn-outline btn-info btn-sm"
                                    onClick={() => actions.backup(target)}
                                />
                            )}
                            {can.restore && (
                                <Button
                                    label={__('Restore')}
                                    icon={RestoreIcon}
                                    className="btn-outline btn-sm btn-success"
                                    onClick={() => actions.restore(target)}
                                />
                            )}
                            {/* The form is still a Livewire page: a full page load. */}
                            {can.update && (
                                <Button label={__('Edit')} icon={PencilIcon} href={edit.url(server.id)} external className="btn-primary btn-sm" />
                            )}
                            {can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    aria-label={__('Delete')}
                                    className="btn-ghost text-error btn-sm lg:tooltip-left"
                                    onClick={() => actions.delete(target)}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="stats mb-6 w-full stats-vertical border border-base-200 bg-base-100 shadow-sm lg:stats-horizontal">
                <Link
                    href={snapshots.url({ query: { serverFilter: server.id } })}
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
                    href={restores.url({ query: { targetServerFilter: server.id } })}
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

            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 lg:basis-2/3">
                    <BackupConfigurations server={server} canUpdate={can.update} />
                </div>

                <div className="flex flex-col gap-4 lg:w-1/3 lg:basis-1/3">
                    <ConnectionCard server={server} />
                    <DumpCard server={server} />
                    {server.agent && (
                        <DetailCard icon={CpuChipIcon} title={__('Agent')}>
                            <div className="space-y-3 p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="truncate text-sm font-medium">{server.agent.name}</span>
                                    <AgentStatusIndicator status={server.agent.status} />
                                </div>
                                {server.agent.lastHeartbeatAgo && (
                                    <p className="text-xs opacity-60">{__('Last heartbeat :time', { time: server.agent.lastHeartbeatAgo })}</p>
                                )}
                            </div>
                        </DetailCard>
                    )}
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
                        onStatusChange={(status) =>
                            router.get(show.url(server.id), status === 'all' ? {} : { jobStatus: status }, {
                                only: ['latestJobs', 'jobFilters'],
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            })
                        }
                    />
                )}
            </div>

            <JobLogsModal jobId={logsJobId} onClose={() => setLogsJobId(null)} />

            {actions.dialogs}
        </>
    );
}

DatabaseServerShow.layout = AppLayout;

function ServerBadges({ server }: { server: ServerDetails }) {
    const backupCount = server.backups.length;

    return (
        <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="badge gap-1.5 badge-ghost whitespace-nowrap">
                <CircleStackIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {server.typeLabel}
            </span>

            {server.ssh && (
                <span className="badge max-w-full gap-1.5 whitespace-nowrap badge-warning">
                    <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                        {__('SSH tunnel')} <code className="font-mono">{server.ssh}</code>
                    </span>
                </span>
            )}

            {server.agent && (
                <span className={cn('badge max-w-full gap-1.5 whitespace-nowrap', server.agent.online ? 'badge-success' : 'badge-error')}>
                    {server.agent.online ? (
                        <SignalIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                        <SignalSlashIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">
                        {__('Agent')}: {server.agent.name}
                    </span>
                    <span className={cn('status shrink-0', server.agent.online ? 'animate-pulse status-success' : 'status-error')} />
                </span>
            )}

            {server.backupsEnabled ? (
                <span className="badge gap-1.5 whitespace-nowrap badge-success">
                    <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {trans_choice(
                        '{0} Backups enabled (no config)|{1} Backups enabled (:count config)|[2,*] Backups enabled (:count configs)',
                        backupCount,
                    )}
                </span>
            ) : (
                <span className="badge gap-1.5 whitespace-nowrap badge-warning">
                    <NoSymbolIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {__('Backups disabled')}
                </span>
            )}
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

function NotificationsStat({ notifications }: { notifications: Props['notifications'] }) {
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
                            <span key={position} className="badge gap-1 badge-ghost badge-sm" title={channel.typeLabel}>
                                <NotificationChannelTypeIcon type={channel.type} className="h-3 w-3" />
                                <span className="normal-case">{channel.name}</span>
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function BackupConfigurations({ server, canUpdate }: { server: ServerDetails; canUpdate: boolean }) {
    return (
        <div className="card overflow-hidden bg-base-100 shadow-sm card-border">
            <div className="flex items-center justify-between border-b border-base-200 px-4 py-3">
                <div className="flex items-center gap-2.5">
                    <ServerStackIcon className="h-4 w-4 opacity-60" aria-hidden="true" />
                    <h2 className="text-sm font-semibold">{__('Backup Configurations')}</h2>
                    <span className="badge badge-ghost badge-sm">{server.backups.length}</span>
                </div>
                {!server.backupsEnabled && <span className="badge badge-sm badge-warning">{__('Disabled')}</span>}
            </div>

            <div className="p-4">
                {server.backups.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-center">
                        <div className="avatar avatar-placeholder">
                            <div className="h-12 w-12 rounded-full bg-base-200">
                                <ServerStackIcon className="h-6 w-6 opacity-50" aria-hidden="true" />
                            </div>
                        </div>
                        <div>
                            <p className="text-sm font-medium">{__('No backup configurations')}</p>
                            <p className="mt-1 text-xs opacity-60">{__('Add a backup configuration to start protecting this server.')}</p>
                        </div>
                        {canUpdate && (
                            <Button
                                label={__('Add a backup configuration')}
                                icon={PlusIcon}
                                href={edit.url(server.id)}
                                external
                                className="btn-primary btn-sm"
                            />
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {server.backups.map((backup) => (
                            <BackupSummary key={backup.id} backup={backup} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function BackupSummary({ backup }: { backup: BackupConfiguration }) {
    const VolumeIcon = backup.volumeType ? VOLUME_TYPE_ICONS[backup.volumeType] : null;
    const NameIcon = backup.namesArePaths ? DocumentIcon : CircleStackIcon;

    return (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3.5">
            <dl className="grid gap-x-4 gap-y-2 text-sm" style={{ gridTemplateColumns: 'auto 1fr' }}>
                {(backup.what || backup.names.length > 0) && (
                    <>
                        <SummaryTerm icon={CircleStackIcon} label={__('What')} />
                        <dd className="font-semibold text-base-content">
                            {backup.names.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {backup.names.map((name) => (
                                        <span key={name} className="badge badge-ghost font-mono badge-sm normal-case">
                                            <NameIcon className="mr-1 h-3 w-3 opacity-60" aria-hidden="true" />
                                            {name}
                                        </span>
                                    ))}
                                </div>
                            ) : backup.pattern ? (
                                <span className="inline-flex items-center gap-1.5">
                                    {__('Databases matching')}
                                    <code className="rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs">/{backup.pattern}/i</code>
                                </span>
                            ) : (
                                backup.what
                            )}
                        </dd>
                    </>
                )}

                {backup.excludedTables.length > 0 && (
                    <>
                        <SummaryTerm icon={NoSymbolIcon} label={__('Excluded')} />
                        <dd className="flex flex-wrap items-center gap-1.5">
                            {backup.excludedTables.map((table) => (
                                <code key={table} className="rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs break-all">
                                    {table}
                                </code>
                            ))}
                        </dd>
                    </>
                )}

                {backup.where && (
                    <>
                        <SummaryTerm icon={ServerStackIcon} label={__('Where')} />
                        <dd className="inline-flex items-center gap-1.5 font-semibold text-base-content">
                            {VolumeIcon && <VolumeIcon className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
                            <span>
                                {backup.where}
                                {backup.path && <span className="font-mono text-xs font-normal text-base-content/50"> / {backup.path}</span>}
                            </span>
                        </dd>
                    </>
                )}

                <SummaryTerm icon={ClockIcon} label={__('When')} />
                <dd className="font-semibold text-base-content">{backup.when}</dd>

                <SummaryTerm icon={ArchiveBoxIcon} label={__('Keep')} />
                <dd className="font-semibold text-base-content">{backup.keep}</dd>
            </dl>
        </div>
    );
}

function SummaryTerm({ icon: Icon, label }: { icon: IconComponent; label: string }) {
    return (
        <dt className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-base-content/50 uppercase">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
        </dt>
    );
}

function DetailCard({ icon: Icon, title, children }: { icon: IconComponent; title: string; children: ReactNode }) {
    return (
        <div className="card overflow-hidden bg-base-100 shadow-sm card-border">
            <div className="flex items-center gap-2.5 border-b border-base-200 px-4 py-3">
                <Icon className="h-4 w-4 opacity-60" aria-hidden="true" />
                <h2 className="text-sm font-semibold">{title}</h2>
            </div>
            {children}
        </div>
    );
}

function DetailRow({ icon: Icon, label, children }: { icon: IconComponent; label: string; children: ReactNode }) {
    return (
        <li className="list-row">
            <Icon className="h-4 w-4 opacity-60" aria-hidden="true" />
            <div className="min-w-0">
                <div className="text-xs font-semibold uppercase opacity-60">{label}</div>
                {children}
            </div>
        </li>
    );
}

function ConnectionCard({ server }: { server: ServerDetails }) {
    return (
        <div className="card overflow-hidden bg-base-100 shadow-sm card-border">
            <div className="flex items-center gap-2.5 border-b border-base-200 px-4 py-3">
                <DatabaseTypeIcon type={server.type} className="h-4 w-4" />
                <h2 className="text-sm font-semibold">{__('Connection')}</h2>
            </div>
            <ul className="list">
                {server.type === 'sqlite' ? (
                    <DetailRow icon={DocumentIcon} label={__('Database files')}>
                        <div className="font-mono text-sm break-all">
                            {server.databaseFiles.map((path) => (
                                <div key={path}>{path}</div>
                            ))}
                        </div>
                    </DetailRow>
                ) : (
                    <>
                        <DetailRow icon={WifiIcon} label={__('Host / Port')}>
                            <div className="font-mono text-sm">
                                {server.host}
                                <span className="opacity-50">:{server.port}</span>
                            </div>
                        </DetailRow>
                        {server.username && (
                            <DetailRow icon={KeyIcon} label={__('Username')}>
                                <div className="font-mono text-sm">{server.username}</div>
                            </DetailRow>
                        )}
                        <DetailRow icon={LockClosedIcon} label={__('Password')}>
                            <div className="font-mono text-sm tracking-widest opacity-60">{server.hasPassword ? '••••••••' : '—'}</div>
                        </DetailRow>
                        {server.ssl !== null && (
                            <DetailRow icon={ShieldCheckIcon} label={__('SSL')}>
                                <div className={cn('text-xs font-medium', server.ssl ? 'text-success' : 'opacity-60')}>
                                    {server.ssl ? __('Enabled') : __('Disabled')}
                                </div>
                            </DetailRow>
                        )}
                        {server.authSource && (
                            <DetailRow icon={IdentificationIcon} label={__('Authentication DB')}>
                                <div className="font-mono text-sm">{server.authSource}</div>
                            </DetailRow>
                        )}
                    </>
                )}
            </ul>
        </div>
    );
}

function DumpCard({ server }: { server: ServerDetails }) {
    if (!server.dumpFlags && server.dumpFormat !== 'custom') {
        return null;
    }

    return (
        <DetailCard icon={CommandLineIcon} title={__('Dump configuration')}>
            <ul className="list">
                {server.dumpFormat !== null && (
                    <DetailRow icon={DocumentTextIcon} label={__('Format')}>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {server.dumpFormat === 'custom' ? (
                                <span className="badge gap-1.5 badge-info">
                                    <CubeIcon className="h-3 w-3" aria-hidden="true" />
                                    {__('Custom (pg_restore)')}
                                </span>
                            ) : (
                                <span className="badge gap-1.5 badge-ghost">
                                    <DocumentIcon className="h-3 w-3" aria-hidden="true" />
                                    {__('Plain SQL (psql -f)')}
                                </span>
                            )}
                        </div>
                    </DetailRow>
                )}
                {server.dumpFlags && (
                    <DetailRow icon={AdjustmentsHorizontalIcon} label={__('Extra flags')}>
                        <code className="mt-1 inline-block rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs break-all">{server.dumpFlags}</code>
                    </DetailRow>
                )}
            </ul>
        </DetailCard>
    );
}
