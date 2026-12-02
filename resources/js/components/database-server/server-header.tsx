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
            </div>
        </div>
    );
}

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
