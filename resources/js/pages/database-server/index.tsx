import {
    ArchiveBoxIcon,
    ArrowUturnLeftIcon,
    DocumentIcon,
    EllipsisVerticalIcon,
    EyeIcon,
    NoSymbolIcon,
    PauseCircleIcon,
    PencilIcon,
    PlayCircleIcon,
    PlusIcon,
    QueueListIcon,
    TableCellsIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';
import { Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { AgentStatusIndicator, type AgentStatus } from '@/components/agent-status-indicator';
import { BackupChip } from '@/components/database-server/backup-chip';
import type { BackupConfiguration } from '@/components/database-server/backup-configuration';
import { BackupIcon } from '@/components/database-server/backup-icons';
import { ServerConnectionStatus } from '@/components/database-server/connection-status';
import { NotificationIndicator, type ServerNotifications } from '@/components/database-server/notification-indicator';
import { useServerActions } from '@/components/database-server/server-actions';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { FilteredIndexHeader } from '@/components/filtered-index-header';
import { RestoreIcon } from '@/components/restore/restore-icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Dropdown } from '@/components/ui/dropdown';
import { MenuItem, MenuSeparator } from '@/components/ui/menu';
import { Popover } from '@/components/ui/popover';
import type { SelectOption } from '@/components/ui/select';
import { Tooltip } from '@/components/ui/tooltip';
import { useIndexFilters } from '@/hooks/use-index-filters';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { create, edit, show } from '@/routes/database-servers';
import { index as restores } from '@/routes/restores';
import { index as snapshots } from '@/routes/snapshots';
import type { IndexFilters, Paginated } from '@/types';
import { Badge } from '@/components/ui/badge';

export interface ServerRow {
    id: string;
    name: string;
    description: string | null;
    type: DatabaseTypeValue;
    typeLabel: string;
    connectionLabel: string;
    connectionDetails: string;
    ssh: string | null;
    agent: { name: string; online: boolean; status: AgentStatus } | null;
    notifications: ServerNotifications;
    backupsEnabled: boolean;
    backups: BackupConfiguration[];
    snapshotsCount: number;
    restoresCount: number;
    deleteSnapshotCount: number;
    can: {
        /** "Backup now" on every configuration. */
        backup: boolean;
        /** "Backup now" on one configuration. */
        backupConfiguration: boolean;
        backupDatabases: boolean;
        restore: boolean;
        adminer: boolean;
        update: boolean;
        toggleBackups: boolean;
        delete: boolean;
    };
}

type Filters = { search: string; dbTypeFilter: string };

export interface Props {
    servers: Paginated<ServerRow>;
    filters: IndexFilters<Filters>;
    options: { types: SelectOption[] };
    notificationChannelsCount: number;
    can: { create: boolean };
}

export default function DatabaseServerIndex({ servers, filters, options, notificationChannelsCount, can }: Props) {
    const { values, set, sort, toggleSort, clear, hasFilters } = useIndexFilters(filters, ['servers']);
    const actions = useServerActions();

    const columns: Column<ServerRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            sortable: true,
            className: 'w-72',
            render: (server) => (
                <div className="flex items-center gap-2 overflow-hidden">
                    <div className="relative inline-flex">
                        <DatabaseTypeIcon type={server.type} className="h-6 w-6" />
                        <div className="absolute -top-1 -right-1">
                            <ServerConnectionStatus serverId={server.id} />
                        </div>
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <Link href={show.url(server.id)} className="table-cell-primary link truncate link-hover hover:text-primary">
                                {server.name}
                            </Link>
                            {server.ssh && (
                                <Popover trigger={<Badge value="SSH" className="cursor-pointer badge-warning" />} label="SSH">
                                    {__('Via')} {server.ssh}
                                </Popover>
                            )}
                            {server.agent && (
                                <Popover
                                    trigger={
                                        <Badge
                                            value={__('Agent')}
                                            className={cn('cursor-pointer', server.agent.online ? 'badge-success' : 'badge-error')}
                                        />
                                    }
                                    label={__('Agent')}
                                    className="flex items-center gap-2"
                                >
                                    <span>
                                        {__('Via')} {server.agent.name}
                                    </span>
                                    <AgentStatusIndicator status={server.agent.status} />
                                </Popover>
                            )}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-base-content/70">
                            <NotificationIndicator notifications={server.notifications} totalChannels={notificationChannelsCount} />
                            <Popover
                                trigger={
                                    <span className="flex min-w-0 cursor-pointer items-center gap-1">
                                        {server.type === 'sqlite' && <DocumentIcon className="h-3 w-3" aria-hidden="true" />}
                                        <span className="block truncate font-mono">{server.connectionLabel}</span>
                                    </span>
                                }
                                triggerClassName="min-w-0"
                                className="font-mono"
                            >
                                {server.connectionDetails}
                            </Popover>
                        </div>
                        {server.description && <div className="text-sm text-base-content/50">{server.description}</div>}
                    </div>
                </div>
            ),
        },
        {
            key: 'backup',
            label: __('Backup'),
            className: 'overflow-hidden hidden sm:table-cell',
            cellClassName: 'overflow-hidden hidden sm:table-cell',
            render: (server) =>
                !server.backupsEnabled ? (
                    <Badge value={__('Disabled')} icon={NoSymbolIcon} className="badge-warning" />
                ) : server.backups.length === 0 ? (
                    <span className="text-base-content/50">—</span>
                ) : (
                    <div className="flex w-full min-w-0 flex-col gap-1">
                        {server.backups.map((backup) => (
                            <BackupChip
                                key={backup.id}
                                backup={backup}
                                onRun={server.can.backupConfiguration ? () => actions.backup(server, backup.id) : undefined}
                            />
                        ))}
                    </div>
                ),
        },
        {
            key: 'jobs',
            label: __('Jobs'),
            className: 'w-16 hidden sm:table-cell',
            cellClassName: 'hidden sm:table-cell',
            render: (server) => (
                <div className="flex flex-col items-center justify-center text-center text-sm leading-tight">
                    <JobCountLink
                        href={snapshots.url({ query: { serverFilter: server.id } })}
                        count={server.snapshotsCount}
                        label={__('View snapshots')}
                        icon={<ArchiveBoxIcon className="h-4 w-4" aria-hidden="true" />}
                        className="hover:text-info"
                    />
                    <JobCountLink
                        href={restores.url({ query: { targetServerFilter: server.id } })}
                        count={server.restoresCount}
                        label={__('View restores')}
                        icon={<ArrowUturnLeftIcon className="h-4 w-4" aria-hidden="true" />}
                        className="hover:text-success"
                    />
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title={__('Database Servers')} />

            <FilteredIndexHeader
                title={__('Database Servers')}
                search={values.search}
                onSearch={(value) => set('search', value)}
                selects={[
                    {
                        key: 'dbTypeFilter',
                        label: __('Type'),
                        placeholder: __('All Types'),
                        options: options.types,
                        value: values.dbTypeFilter,
                        className: 'w-40',
                    },
                ]}
                onSelect={(key, value) => set(key as keyof Filters, value)}
                hasFilters={hasFilters}
                onClear={clear}
            >
                {can.create && <Button label={__('Add Server')} href={create.url()} icon={PlusIcon} className="btn-primary btn-sm" />}
            </FilteredIndexHeader>

            <Card shadow>
                <DataTable
                    columns={columns}
                    rows={servers}
                    rowKey={(server) => server.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['servers']}
                    tableClassName="table-fixed"
                    empty={
                        hasFilters ? (
                            __('No database servers found matching your filters.')
                        ) : (
                            <>
                                {__('No database servers yet.')}
                                {can.create && (
                                    <>
                                        {' '}
                                        <Link href={create.url()} className="link link-primary">
                                            {__('Create your first one.')}
                                        </Link>
                                    </>
                                )}
                            </>
                        )
                    }
                    actions={(server) => <RowActions server={server} actions={actions} />}
                />
            </Card>

            {actions.dialogs}
        </>
    );
}

DatabaseServerIndex.layout = AppLayout;

function RowActions({ server, actions }: { server: ServerRow; actions: ReturnType<typeof useServerActions> }) {
    const { can } = server;

    return (
        <div className="flex justify-end">
            <Dropdown icon={EllipsisVerticalIcon} label={__('Actions')} triggerClassName="btn-ghost btn-sm" right>
                <MenuItem title={__('View')} icon={EyeIcon} href={show.url(server.id)} />
                {can.adminer && (
                    <MenuItem title={__('Browse')} icon={TableCellsIcon} className="text-accent" onClick={() => actions.browse(server)} />
                )}

                {(can.backup || can.restore) && <MenuSeparator />}
                {can.backup && <MenuItem title={__('Backup now')} icon={BackupIcon} className="text-info" onClick={() => actions.backup(server)} />}
                {can.backupDatabases && (
                    <MenuItem
                        title={__('Backup selected databases')}
                        icon={QueueListIcon}
                        className="text-info"
                        onClick={() => actions.backupDatabases(server)}
                    />
                )}
                {can.restore && (
                    <MenuItem title={__('Restore')} icon={RestoreIcon} className="text-success" onClick={() => actions.restore(server)} />
                )}

                {(can.update || can.toggleBackups) && <MenuSeparator />}
                {can.update && <MenuItem title={__('Edit')} icon={PencilIcon} href={edit.url(server.id)} />}
                {can.toggleBackups && (
                    <MenuItem
                        title={server.backupsEnabled ? __('Disable Backup') : __('Enable Backup')}
                        icon={server.backupsEnabled ? PauseCircleIcon : PlayCircleIcon}
                        onClick={() => actions.switchBackups(server, !server.backupsEnabled)}
                    />
                )}

                {can.delete && (
                    <>
                        <MenuSeparator />
                        <MenuItem title={__('Delete')} icon={TrashIcon} className="text-error" onClick={() => actions.delete(server)} />
                    </>
                )}
            </Dropdown>
        </div>
    );
}

interface JobCountLinkProps {
    href: string;
    count: number;
    label: string;
    icon: ReactNode;
    className: string;
}

/**
 * A count of snapshots or restores linking to them, dimmed when there are none.
 */
function JobCountLink({ href, count, label, icon, className }: JobCountLinkProps) {
    return (
        <Tooltip tip={label}>
            <Link
                href={href}
                aria-label={`${label}: ${count}`}
                className={cn(
                    'flex items-center gap-1 transition-colors',
                    className,
                    count === 0 && 'pointer-events-none cursor-not-allowed opacity-50',
                )}
            >
                {icon}
                <span>{count}</span>
            </Link>
        </Tooltip>
    );
}
