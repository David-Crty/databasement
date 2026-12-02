import { ArrowDownTrayIcon, ExclamationTriangleIcon, ServerStackIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';

import { CancelJobButton } from '@/components/cancel-job-button';
import { DatabaseTypeIcon } from '@/components/database-type-icon';
import { ViewLogsButton } from '@/components/job-logs-modal';
import { JobStatusCell } from '@/components/job-status-indicator';
import { RestoreIcon } from '@/components/restore/restore-icons';
import { SnapshotComment } from '@/components/snapshot/snapshot-comment';
import { SnapshotLockButton } from '@/components/snapshot/snapshot-lock-button';
import { SnapshotVolumeBadge } from '@/components/snapshot-volume-badge';
import { Button } from '@/components/ui/button';
import type { Column } from '@/components/ui/data-table';
import { Popover } from '@/components/ui/popover';
import { Tooltip } from '@/components/ui/tooltip';
import { __ } from '@/lib/i18n';
import { show as showServer } from '@/routes/database-servers';
import { download } from '@/routes/snapshots';

import type { SnapshotRow } from './types';

interface CommentEditing {
    /** The snapshot whose comment is being edited. */
    editing: string | null;
    onEdit: (snapshotId: string) => void;
    onDone: () => void;
}

/**
 * The columns of the snapshots list.
 */
export function snapshotColumns(comment: CommentEditing): Column<SnapshotRow>[] {
    return [
        {
            key: 'subject',
            label: __('Database'),
            render: (snapshot) => <SnapshotSubject snapshot={snapshot} comment={comment} />,
        },
        {
            key: 'status',
            label: __('Status'),
            sortable: true,
            className: 'w-36',
            render: (snapshot) => <JobStatusCell status={snapshot.status} runningFor={snapshot.job.runningFor} />,
        },
        {
            key: 'duration_ms',
            label: __('Duration'),
            sortable: true,
            className: 'w-24 whitespace-nowrap',
            render: (snapshot) => <span className="font-mono text-sm">{snapshot.job.duration ?? '-'}</span>,
        },
        {
            key: 'file_size',
            label: __('Size'),
            sortable: true,
            className: 'w-24 whitespace-nowrap',
            render: (snapshot) => <span className="font-mono text-sm">{snapshot.size ?? '-'}</span>,
        },
        {
            key: 'created_at',
            label: __('Created'),
            sortable: true,
            className: 'w-48',
            render: (snapshot) => (
                <>
                    <div className="table-cell-primary">{snapshot.createdAgo}</div>
                    <div className="text-sm text-base-content/60">{snapshot.createdAt}</div>
                </>
            ),
        },
    ];
}

/**
 * What a snapshot is: its database, server, volumes, flags and comment.
 */
function SnapshotSubject({ snapshot, comment }: { snapshot: SnapshotRow; comment: CommentEditing }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <DatabaseTypeIcon type={snapshot.databaseType} />
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="table-cell-primary truncate">{snapshot.databaseName}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Link href={showServer.url(snapshot.server.id)} className="badge gap-1 badge-ghost badge-xs hover:text-primary">
                        <ServerStackIcon className="h-3 w-3" aria-hidden="true" />
                        {snapshot.server.name}
                    </Link>
                    {snapshot.volumes.map((volume, index) => (
                        <SnapshotVolumeBadge key={index} volume={volume} />
                    ))}
                    {snapshot.missingFile && (
                        <Popover
                            trigger={
                                <span className="badge cursor-help gap-1 badge-xs badge-warning">
                                    <ExclamationTriangleIcon className="h-3 w-3" aria-hidden="true" />
                                    {__('File missing')}
                                </span>
                            }
                        >
                            <div className="space-y-1 text-xs">
                                <div className="font-semibold text-warning">{__('Backup file not found on volume')}</div>
                                {snapshot.missingFile.lastVerifiedAt && (
                                    <div className="text-base-content/70">
                                        {__('Last checked')}: {snapshot.missingFile.lastVerifiedAt} ({snapshot.missingFile.lastVerifiedAgo})
                                    </div>
                                )}
                            </div>
                        </Popover>
                    )}
                    {!snapshot.deleting && <SnapshotLockButton snapshotId={snapshot.id} locked={snapshot.locked} canLock={snapshot.can.lock} />}
                </div>
                <SnapshotComment
                    snapshotId={snapshot.id}
                    comment={snapshot.comment}
                    canEdit={snapshot.can.comment}
                    editing={comment.editing === snapshot.id}
                    onEdit={() => comment.onEdit(snapshot.id)}
                    onDone={comment.onDone}
                />
            </div>
        </div>
    );
}

interface SnapshotActionsProps {
    snapshot: SnapshotRow;
    onRestore: () => void;
    onDownload: () => void;
    onViewLogs: (jobId: string) => void;
    onDelete: () => void;
}

/**
 * The actions of a snapshot row, each shown when the user may run it.
 */
export function SnapshotActions({ snapshot, onRestore, onDownload, onViewLogs, onDelete }: SnapshotActionsProps) {
    return (
        <div className="flex items-center justify-end gap-1">
            {snapshot.can.restore && (
                <Button icon={RestoreIcon} tooltip={__('Restore')} className="btn-ghost text-success btn-sm" onClick={onRestore} />
            )}
            {snapshot.can.download &&
                (snapshot.downloads.length > 1 ? (
                    <Button icon={ArrowDownTrayIcon} tooltip={__('Download')} className="btn-ghost text-primary btn-sm" onClick={onDownload} />
                ) : (
                    <Button
                        icon={ArrowDownTrayIcon}
                        href={download.url(snapshot.id)}
                        external
                        tooltip={__('Download')}
                        aria-label={__('Download')}
                        className="btn-ghost text-primary btn-sm"
                    />
                ))}
            <ViewLogsButton jobId={snapshot.job.id} onView={onViewLogs} />
            {snapshot.can.delete && <Button icon={TrashIcon} tooltip={__('Delete')} className="btn-ghost text-error btn-sm" onClick={onDelete} />}
            {snapshot.can.deleteIfUnlocked && (
                // The tooltip sits on the wrapper: a disabled button gets no pointer events.
                <Tooltip tip={__('This snapshot is locked. Unlock it to delete.')}>
                    <span className="cursor-not-allowed">
                        <Button icon={TrashIcon} aria-label={__('Delete')} className="btn-ghost opacity-30 btn-sm" disabled />
                    </span>
                </Tooltip>
            )}
            {snapshot.job.can.cancel && <CancelJobButton jobId={snapshot.job.id} restoreTarget={null} />}
        </div>
    );
}
