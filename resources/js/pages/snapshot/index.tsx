import { ArchiveBoxIcon, InformationCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Head, router, usePoll } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Snapshot/SnapshotController';
import { create as previewDeletion, store as deleteSelection } from '@/actions/App/Http/Controllers/Web/Snapshot/SnapshotDeletionController';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { FilteredIndexHeader } from '@/components/filtered-index-header';
import { JobLogsModal } from '@/components/job-logs-modal';
import { RestoreWizard, type RestoreWizardRequest } from '@/components/restore/restore-wizard';
import { SnapshotActions, snapshotColumns } from '@/components/snapshot/snapshot-columns';
import { SnapshotDownloadModal } from '@/components/snapshot/snapshot-download-modal';
import { SnapshotSelectionBar } from '@/components/snapshot/snapshot-selection-bar';
import type { SnapshotRow } from '@/components/snapshot/types';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import type { SelectOption } from '@/components/ui/select';
import { useIndexFilters } from '@/hooks/use-index-filters';
import { useJsonAction } from '@/hooks/use-json-action';
import { useLinkedJob } from '@/hooks/use-linked-job';
import AppLayout from '@/layouts/app-layout';
import { __, trans_choice } from '@/lib/i18n';
import type { IndexFilters, Paginated } from '@/types';

/** The list refreshes this often, except while a comment is being edited. */
const POLL_MS = 30000;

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
type Deleting = { snapshot: SnapshotRow } | { deletable: number; skipped: number; selection: Selection };

export default function SnapshotIndex({ snapshots, filters, options, linkedJob, can }: Props) {
    const { values, set, sort, toggleSort, clear, hasFilters } = useIndexFilters(filters, ['snapshots']);
    const [deleting, setDeleting] = useState<Deleting | null>(null);
    const [keepFiles, setKeepFiles] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [editingComment, setEditingComment] = useState<string | null>(null);
    const [logsJobId, setLogsJobId] = useLinkedJob(linkedJob.id);
    const [downloading, setDownloading] = useState<SnapshotRow | null>(null);
    const [restoring, setRestoring] = useState<RestoreWizardRequest | null>(null);
    const preview = useJsonAction<Selection, { selected: number; deletable: number; skipped: number }>(previewDeletion());
    const { start: startPolling, stop: stopPolling } = usePoll(POLL_MS, { only: ['snapshots'] });

    if (editingComment !== null && !snapshots.data.some((snapshot) => snapshot.id === editingComment)) {
        setEditingComment(null);
    }

    useEffect(() => (editingComment === null ? startPolling() : stopPolling()), [editingComment, startPolling, stopPolling]);

    // The selection belongs to the filters it was made under: changing them starts it over.
    const appliedFilters = JSON.stringify(filters.values);
    const [picked, setPicked] = useState({ filters: appliedFilters, ids: [] as string[], allMatching: false });

    if (picked.filters !== appliedFilters) {
        setPicked({ filters: appliedFilters, ids: [], allMatching: false });
    }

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
                    setDeleting({ deletable: counts.deletable, skipped: counts.skipped, selection });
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
            data: single ? { keep_files: keepFiles } : { ...deleting.selection, keep_files: keepFiles },
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: () => !single && clearSelection(),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });
    };

    const columns = snapshotColumns({
        editing: editingComment,
        onEdit: setEditingComment,
        onDone: (snapshotId) => setEditingComment((current) => (current === snapshotId ? null : current)),
    });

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
                    <SnapshotSelectionBar
                        selected={selected.length}
                        allMatching={allMatching}
                        total={total}
                        canSelectAll={pageFullySelected && total > pageIds.length}
                        onSelectAll={() => setPicked({ filters: appliedFilters, ids: selected, allMatching: true })}
                        onClear={clearSelection}
                        onDelete={confirmBulkDelete}
                        loading={preview.processing}
                    />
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
                        <SnapshotActions
                            snapshot={snapshot}
                            onRestore={() => setRestoring({ mode: 'snapshot', snapshotId: snapshot.id })}
                            onDownload={() => setDownloading(snapshot)}
                            onViewLogs={setLogsJobId}
                            onDelete={() => {
                                setKeepFiles(false);
                                setDeleting({ snapshot });
                            }}
                        />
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
