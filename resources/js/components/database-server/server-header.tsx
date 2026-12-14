import {
    ArrowLeftIcon,
    CheckCircleIcon,
    CircleStackIcon,
    NoSymbolIcon,
    PencilIcon,
    ShieldCheckIcon,
    SignalIcon,
    SignalSlashIcon,
    TableCellsIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';

import { CopyButton } from '@/components/copy-button';
import { BackupIcon } from '@/components/database-server/backup-icons';
import { ConnectionStatusDot, type ConnectionStatus } from '@/components/database-server/connection-status';
import type { ServerTarget, useServerActions } from '@/components/database-server/server-actions';
import { DatabaseTypeIcon } from '@/components/database-type-icon';
import { RestoreIcon } from '@/components/restore/restore-icons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { __, trans_choice } from '@/lib/i18n';
import { edit, index } from '@/routes/database-servers';

import type { ServerDetails } from './types';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface ServerHeaderProps {
    server: ServerDetails;
    target: ServerTarget;
    connection: ConnectionStatus | undefined;
    can: { backup: boolean; restore: boolean; adminer: boolean; update: boolean; delete: boolean };
    actions: ReturnType<typeof useServerActions>;
}

/**
 * The top card of a server's page: its logo and connection dot, name, id,
 * badges, and the actions the user may run.
 */
export function ServerHeader({ server, target, connection, can, actions }: ServerHeaderProps) {
    return (
        <Card shadow className="mb-6">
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
                            <CopyButton text={server.id} label={__('Copy ID')} className="btn-circle shrink-0" />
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
                    {can.update && <Button label={__('Edit')} icon={PencilIcon} href={edit.url(server.id)} className="btn-primary btn-sm" />}
                    {can.delete && (
                        <Button
                            icon={TrashIcon}
                            tooltip={__('Delete')}
                            aria-label={__('Delete')}
                            className="btn-ghost text-error btn-sm"
                            onClick={() => actions.delete(target)}
                        />
                    )}
                </div>
            </div>
        </Card>
    );
}

function ServerBadges({ server }: { server: ServerDetails }) {
    const backupCount = server.backups.length;

    return (
        <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge value={server.typeLabel} icon={CircleStackIcon} className="badge-ghost whitespace-nowrap" />

            {server.ssh && (
                <Badge icon={ShieldCheckIcon} className="max-w-full whitespace-nowrap badge-warning">
                    <span className="truncate">
                        {__('SSH tunnel')} <code className="font-mono">{server.ssh}</code>
                    </span>
                </Badge>
            )}

            {server.agent && (
                <Badge
                    icon={server.agent.online ? SignalIcon : SignalSlashIcon}
                    className={cn('max-w-full whitespace-nowrap', server.agent.online ? 'badge-success' : 'badge-error')}
                >
                    <span className="truncate">
                        {__('Agent')}: {server.agent.name}
                    </span>
                    <span className={cn('status shrink-0', server.agent.online ? 'animate-pulse status-success' : 'status-error')} />
                </Badge>
            )}

            {server.backupsEnabled ? (
                <Badge icon={CheckCircleIcon} className="whitespace-nowrap badge-success">
                    {trans_choice(
                        '{0} Backups enabled (no config)|{1} Backups enabled (:count config)|[2,*] Backups enabled (:count configs)',
                        backupCount,
                    )}
                </Badge>
            ) : (
                <Badge value={__('Backups disabled')} icon={NoSymbolIcon} className="whitespace-nowrap badge-warning" />
            )}
        </div>
    );
}
