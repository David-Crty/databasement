import {
    ArchiveBoxIcon,
    ArrowDownTrayIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon,
    ServerStackIcon,
    TrashIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline';
import { Head, router, usePoll } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Snapshot/SnapshotController';
import { create as previewDeletion, store as deleteSelection } from '@/actions/App/Http/Controllers/Web/Snapshot/SnapshotDeletionController';
import { CancelJobButton } from '@/components/cancel-job-button';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { FilteredIndexHeader } from '@/components/filtered-index-header';
import { JobLogsModal, ViewLogsButton } from '@/components/job-logs-modal';
import { JobStatusCell, type DisplayStatus, type JobStatus } from '@/components/job-status-indicator';
import { RestoreIcon } from '@/components/restore/restore-icons';
import { RestoreWizard, type RestoreWizardRequest } from '@/components/restore/restore-wizard';
import { SnapshotComment } from '@/components/snapshot/snapshot-comment';
import { SnapshotDownloadModal, type SnapshotDownload } from '@/components/snapshot/snapshot-download-modal';
import { SnapshotLockButton } from '@/components/snapshot/snapshot-lock-button';
import { SnapshotVolumeBadge, type SnapshotVolume } from '@/components/snapshot-volume-badge';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Popover } from '@/components/ui/popover';
import type { SelectOption } from '@/components/ui/select';
import { useIndexFilters } from '@/hooks/use-index-filters';
import { useJsonAction } from '@/hooks/use-json-action';
import AppLayout from '@/layouts/app-layout';
import { __, trans_choice } from '@/lib/i18n';
import { show as showServer } from '@/routes/database-servers';
import { download } from '@/routes/snapshots';
import type { IndexFilters, Paginated } from '@/types';

/** The list refreshes this often, except while a comment is being edited. */
const POLL_MS = 30000;

export interface SnapshotRow {
    id: string;
    databaseName: string;
    databaseType: DatabaseTypeValue;
    server: { id: string; name: string };
    status: DisplayStatus;
    job: { id: string; status: JobStatus; runningFor: string | null; duration: string | null; can: { cancel: boolean } };
    size: string | null;
    createdAt: string | null;
    createdAgo: string | null;
    comment: string | null;
    locked: boolean;
    deleting: boolean;
    missingFile: { lastVerifiedAt: string | null; lastVerifiedAgo: string | null } | null;
    volumes: SnapshotVolume[];
    downloads: SnapshotDownload[];
    can: { restore: boolean; download: boolean; delete: boolean; deleteIfUnlocked: boolean; lock: boolean; comment: boolean };
}

type Filters = { search: string; statusFilter: string; serverFilter: string; dbTypeFilter: string; flagFilter: string };

export interface Props {
    snapshots: Paginated<SnapshotRow>;
    filters: IndexFilters<Filters>;
    options: { statuses: SelectOption[]; servers: SelectOption[]; types: SelectOption[]; flags: SelectOption[] };
    linkedJob: { id: string | null; error: string | null };
    can: { bulkDelete: boolean };
}

/** The ticked rows, or every snapshot matching the filters (SelectsSnapshots). */
type Selection = { ids: string[] } | (Filters & { all_matching: number; sort: string; direction: string });

/** What the confirmation deletes: one snapshot, or the selection with its counts. */
type Deleting = { snapshot: SnapshotRow } | { deletable: number; skipped: number };

export default function SnapshotIndex({ snapshots, filters, options, linkedJob, can }: Props) {
    const { values, set, sort, toggleSort, clear, hasFilters } = useIndexFilters(filters, ['snapshots']);
    const [deleting, setDeleting] = useState<Deleting | null>(null);
    const [keepFiles, setKeepFiles] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [editingComment, setEditingComment] = useState<string | null>(null);
    const [logsJobId, setLogsJobId] = useState<string | null>(linkedJob.id);
    const [downloading, setDownloading] = useState<SnapshotRow | null>(null);
    const [restoring, setRestoring] = useState<RestoreWizardRequest | null>(null);
    const preview = useJsonAction<Selection, { selected: number; deletable: number; skipped: number }>(previewDeletion());
    const { start: startPolling, stop: stopPolling } = usePoll(POLL_MS, { only: ['snapshots'] });

    useEffect(() => (editingComment === null ? startPolling() : stopPolling()), [editingComment, startPolling, stopPolling]);

    // The selection belongs to the filters it was made under: changing them starts it over.
    const appliedFilters = JSON.stringify(filters.values);
    const [picked, setPicked] = useState({ filters: appliedFilters, ids: [] as string[], allMatching: false });
    const { ids: selected, allMatching }: { ids: string[]; allMatching: boolean } =
        picked.filters === appliedFilters ? picked : { ids: [], allMatching: false };
    const setSelected = (ids: string[]) => setPicked({ filters: appliedFilters, ids, allMatching: false });

    const selection: Selection = allMatching
        ? { all_matching: 1, ...filters.values, sort: sort.column, direction: sort.direction }
        : { ids: selected };
    const clearSelection = () => setSelected([]);

    const confirmBulkDelete = () => {
        preview
            .run(selection, {
                onSuccess: (counts) => {
                    setKeepFiles(false);
                    setDeleting({ deletable: counts.deletable, skipped: counts.skipped });
                },
            })
            .catch(() => undefined);
    };

    const confirmDelete = () => {
        if (!deleting) {
            return;
        }

        const single = 'snapshot' in deleting;

        router.visit(single ? destroy(deleting.snapshot.id) : deleteSelection(), {
            data: single ? { keep_files: keepFiles } : { ...selection, keep_files: keepFiles },
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: () => !single && clearSelection(),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });
    };

    const columns: Column<SnapshotRow>[] = [
        {
            key: 'subject',
            label: __('Database'),
            render: (snapshot) => (
                <div className="flex min-w-0 items-center gap-3">
                    <DatabaseTypeIcon type={snapshot.databaseType} />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="table-cell-primary truncate">{snapshot.databaseName}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            {/* The server page is still a Livewire page: a full page load. */}
                            <a href={showServer.url(snapshot.server.id)} className="badge gap-1 badge-ghost badge-xs hover:text-primary">
                                <ServerStackIcon className="h-3 w-3" aria-hidden="true" />
                                {snapshot.server.name}
                            </a>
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
                            {!snapshot.deleting && (
                                <SnapshotLockButton snapshotId={snapshot.id} locked={snapshot.locked} canLock={snapshot.can.lock} />
                            )}
                        </div>
                        <SnapshotComment
                            snapshotId={snapshot.id}
                            comment={snapshot.comment}
                            canEdit={snapshot.can.comment}
                            editing={editingComment === snapshot.id}
                            onEdit={() => setEditingComment(snapshot.id)}
                            onDone={() => setEditingComment(null)}
                        />
                    </div>
                </div>
            ),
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

    const total = snapshots.meta.total;
    const pageIds = snapshots.data.map((snapshot) => snapshot.id);
    const pageFullySelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

    return (
        <>
            <Head title={__('Snapshots')} />

            {linkedJob.error && <Alert title={linkedJob.error} icon={XCircleIcon} className="mb-4 alert-error" />}

            <FilteredIndexHeader
                title={__('Snapshots')}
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
                    {
                        key: 'serverFilter',
                        label: __('Server'),
                        placeholder: __('All Servers'),
                        options: options.servers,
                        value: values.serverFilter,
                        className: 'w-36',
                    },
                    {
                        key: 'statusFilter',
                        label: __('Status'),
                        placeholder: __('All Status'),
                        options: options.statuses,
                        value: values.statusFilter,
                        className: 'w-32',
                    },
                    {
                        key: 'flagFilter',
                        label: __('Show'),
                        placeholder: __('All Snapshots'),
                        options: options.flags,
                        value: values.flagFilter,
                        className: 'w-36',
                    },
                ]}
                onSelect={(key, value) => set(key as keyof Filters, value)}
                hasFilters={hasFilters}
                onClear={clear}
            />

            <Card shadow>
                {can.bulkDelete && selected.length > 0 && (
                    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-base-200 px-4 py-2 text-sm">
                        {allMatching ? (
                            <span>
                                {trans_choice('All :count matching snapshot is selected.|All :count matching snapshots are selected.', total)}
                            </span>
                        ) : (
                            <>
                                <span>{trans_choice(':count snapshot selected.|:count snapshots selected.', selected.length)}</span>
                                {pageFullySelected && total > pageIds.length && (
                                    <Button
                                        label={trans_choice('Select all :count matching snapshot|Select all :count matching snapshots', total)}
                                        onClick={() => setPicked({ filters: appliedFilters, ids: selected, allMatching: true })}
                                        className="btn-link px-0 btn-xs"
                                    />
                                )}
                            </>
                        )}
                        <Button label={__('Clear selection')} onClick={clearSelection} className="btn-ghost btn-xs" />
                        <Button
                            label={__('Delete')}
                            icon={TrashIcon}
                            loading={preview.processing}
                            onClick={confirmBulkDelete}
                            className="ml-auto btn-error btn-xs"
                        />
                    </div>
                )}

                <DataTable
                    columns={columns}
                    rows={snapshots}
                    rowKey={(snapshot) => snapshot.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['snapshots']}
                    selection={can.bulkDelete ? { selected, onChange: setSelected } : undefined}
                    rowClassName={(snapshot) =>
                        [
                            'group',
                            snapshot.deleting && 'opacity-60',
                            snapshot.job.status === 'failed' && 'bg-error/5',
                            (snapshot.job.status === 'running' || snapshot.missingFile !== null) && 'bg-warning/5',
                        ]
                            .filter(Boolean)
                            .join(' ')
                    }
                    empty={
                        <div className="flex flex-col items-center justify-center py-12 text-center text-base-content">
                            <ArchiveBoxIcon className="mb-3 h-10 w-10 text-base-content/30" aria-hidden="true" />
                            {hasFilters ? (
                                <>
                                    <p className="font-medium">{__('No snapshots match your filters')}</p>
                                    <p className="mt-1 text-sm text-base-content/60">{__('Try clearing some filters to see more results.')}</p>
                                </>
                            ) : (
                                <>
                                    <p className="font-medium">{__('No snapshots yet')}</p>
                                    <p className="mt-1 text-sm text-base-content/60">
                                        {__('Snapshots will appear here once your first backup completes.')}
                                    </p>
                                </>
                            )}
                        </div>
                    }
                    actions={(snapshot) => (
                        <div className="flex items-center justify-end gap-1">
                            {snapshot.can.restore && (
                                <Button
                                    icon={RestoreIcon}
                                    tooltip={__('Restore')}
                                    className="btn-ghost text-success btn-sm"
                                    onClick={() => setRestoring({ mode: 'snapshot', snapshotId: snapshot.id })}
                                />
                            )}
                            {snapshot.can.download &&
                                (snapshot.downloads.length > 1 ? (
                                    <Button
                                        icon={ArrowDownTrayIcon}
                                        tooltip={__('Download')}
                                        className="btn-ghost text-primary btn-sm"
                                        onClick={() => setDownloading(snapshot)}
                                    />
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
                            <ViewLogsButton jobId={snapshot.job.id} onView={setLogsJobId} />
                            {snapshot.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-sm"
                                    onClick={() => {
                                        setKeepFiles(false);
                                        setDeleting({ snapshot });
                                    }}
                                />
                            )}
                            {snapshot.can.deleteIfUnlocked && (
                                // The title sits on the wrapper: a disabled button gets no pointer events.
                                <span className="cursor-not-allowed" title={__('This snapshot is locked. Unlock it to delete.')}>
                                    <Button icon={TrashIcon} aria-label={__('Delete')} className="btn-ghost opacity-30 btn-sm" disabled />
                                </span>
                            )}
                            {snapshot.job.can.cancel && <CancelJobButton jobId={snapshot.job.id} restoreTarget={null} />}
                        </div>
                    )}
                />
            </Card>

            <JobLogsModal jobId={logsJobId} onClose={() => setLogsJobId(null)} />

            <SnapshotDownloadModal snapshot={downloading} onClose={() => setDownloading(null)} />

            <DeleteConfirmationModal
                open={deleting !== null}
                title={deleting && 'snapshot' in deleting ? __('Delete Snapshot') : __('Delete Snapshots')}
                message={
                    deleting && 'snapshot' in deleting
                        ? __('Are you sure you want to delete this snapshot? The backup file will be permanently removed.')
                        : trans_choice(
                              'Are you sure you want to delete :count snapshot? Its backup files will be permanently removed.|Are you sure you want to delete :count snapshots? Their backup files will be permanently removed.',
                              deleting && 'deletable' in deleting ? deleting.deletable : 0,
                          )
                }
                keepFiles={{ checked: keepFiles, onChange: setKeepFiles }}
                processing={processing}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            >
                {deleting && 'skipped' in deleting && deleting.skipped > 0 && (
                    <Alert icon={InformationCircleIcon} className="mt-4 alert-info">
                        {trans_choice(
                            ':count locked or in-progress snapshot will be skipped.|:count locked or in-progress snapshots will be skipped.',
                            deleting.skipped,
                        )}
                    </Alert>
                )}
            </DeleteConfirmationModal>

            <RestoreWizard request={restoring} onClose={() => setRestoring(null)} />
        </>
    );
}

SnapshotIndex.layout = AppLayout;
