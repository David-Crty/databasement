import { ArrowPathIcon, ArrowTopRightOnSquareIcon, CalendarIcon, PlusIcon, TrashIcon, UserIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Head, Link, router, usePoll } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Restore/RestoreController';
import { CancelJobButton } from '@/components/cancel-job-button';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { FilteredIndexHeader } from '@/components/filtered-index-header';
import { IdPopover } from '@/components/id-popover';
import { JobLogsModal, ViewLogsButton } from '@/components/job-logs-modal';
import { JobStatusCell, type JobStatus } from '@/components/job-status-indicator';
import { RestoreWizard, type RestoreRerun, type RestoreWizardRequest } from '@/components/restore/restore-wizard';
import { RestoreFlow, ServerDatabaseLabel } from '@/components/restore-flow';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import type { SelectOption } from '@/components/ui/select';
import { Tooltip } from '@/components/ui/tooltip';
import { useIndexFilters } from '@/hooks/use-index-filters';
import { useLinkedJob } from '@/hooks/use-linked-job';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index as scheduledRestores } from '@/routes/scheduled-restores';
import { index as snapshots } from '@/routes/snapshots';
import type { IndexFilters, Paginated } from '@/types';

/** The list refreshes this often, so running restores move on by themselves. */
const POLL_MS = 30000;

export interface RestoreRow {
    id: string;
    databaseType: DatabaseTypeValue | null;
    source: { snapshotId: string; databaseName: string; server: { id: string; name: string } } | null;
    target: { schemaName: string; server: { id: string; name: string } | null };
    status: JobStatus;
    job: { id: string; status: JobStatus; runningFor: string | null; duration: string | null; can: { cancel: boolean } };
    restoreTarget: string | null;
    createdAt: string | null;
    createdAgo: string | null;
    scheduledRestore: string | null;
    triggeredBy: string;
    rerun: RestoreRerun | null;
    can: { delete: boolean };
}

type Filters = { search: string; statusFilter: string; sourceServerFilter: string; targetServerFilter: string; dbTypeFilter: string };

export interface Props {
    restores: Paginated<RestoreRow>;
    filters: IndexFilters<Filters>;
    options: { statuses: SelectOption[]; sourceServers: SelectOption[]; targetServers: SelectOption[]; types: SelectOption[] };
    linkedJob: { id: string | null; error: string | null };
    can: { create: boolean };
}

export default function RestoreIndex({ restores, filters, options, linkedJob, can }: Props) {
    const { values, set, sort, toggleSort, clear, hasFilters } = useIndexFilters(filters, ['restores']);
    const [deleting, setDeleting] = useState<RestoreRow | null>(null);
    const [processing, setProcessing] = useState(false);
    const [logsJobId, setLogsJobId] = useLinkedJob(linkedJob.id);
    const [restoring, setRestoring] = useState<RestoreWizardRequest | null>(null);

    usePoll(POLL_MS, { only: ['restores'] });

    const confirmDelete = () => {
        if (!deleting) {
            return;
        }

        router.visit(destroy(deleting.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });
    };

    const columns: Column<RestoreRow>[] = [
        {
            key: 'flow',
            label: __('Source → Target'),
            render: (restore) => (
                <>
                    <RestoreFlow
                        source={
                            <ServerDatabaseLabel
                                type={restore.databaseType}
                                label={restore.source?.databaseName ?? ''}
                                server={restore.source?.server ?? null}
                                deletedLabel={__('(snapshot deleted)')}
                            >
                                {restore.source && (
                                    <Tooltip tip={__('View snapshot')}>
                                        <Link
                                            href={snapshots.url({ query: { search: restore.source.snapshotId } })}
                                            className="shrink-0 text-base-content/40 hover:text-primary"
                                            aria-label={__('View snapshot')}
                                        >
                                            <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                        </Link>
                                    </Tooltip>
                                )}
                            </ServerDatabaseLabel>
                        }
                        target={
                            <ServerDatabaseLabel
                                type={restore.databaseType}
                                label={restore.target.schemaName}
                                server={restore.target.server}
                                deletedLabel={__('(target deleted)')}
                            />
                        }
                    />
                    <div className="mt-1.5">
                        <IdPopover id={restore.id} />
                    </div>
                </>
            ),
        },
        {
            key: 'status',
            label: __('Status'),
            sortable: true,
            className: 'w-36',
            render: (restore) => <JobStatusCell status={restore.status} runningFor={restore.job.runningFor} />,
        },
        {
            key: 'duration_ms',
            label: __('Duration'),
            sortable: true,
            className: 'w-24 whitespace-nowrap',
            render: (restore) => <span className="font-mono text-sm">{restore.job.duration ?? '-'}</span>,
        },
        {
            key: 'created_at',
            label: __('Created'),
            sortable: true,
            className: 'w-52',
            render: (restore) => (
                <>
                    <div className="table-cell-primary">{restore.createdAgo}</div>
                    <div className="text-sm text-base-content/60">{restore.createdAt}</div>
                    {restore.scheduledRestore ? (
                        <div>
                            <Link
                                href={scheduledRestores.url({ query: { search: restore.scheduledRestore } })}
                                title={__('Scheduled restore')}
                                className="mt-1 flex min-w-0 items-center gap-1 text-xs text-base-content/60 hover:text-primary"
                            >
                                <CalendarIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{restore.scheduledRestore}</span>
                            </Link>
                        </div>
                    ) : (
                        <div className="mt-1 flex items-center gap-1 text-xs text-base-content/60">
                            <UserIcon className="h-3 w-3" aria-hidden="true" />
                            <span>{restore.triggeredBy}</span>
                        </div>
                    )}
                </>
            ),
        },
    ];

    return (
        <>
            <Head title={__('Restores')} />

            {linkedJob.error && <Alert title={linkedJob.error} icon={XCircleIcon} className="mb-4 alert-error" />}

            <FilteredIndexHeader
                title={__('Restores')}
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
                        key: 'sourceServerFilter',
                        label: __('Source Server'),
                        placeholder: __('Source Server'),
                        compactPlaceholder: __('Source'),
                        stackedPlaceholder: __('All Servers'),
                        options: options.sourceServers,
                        value: values.sourceServerFilter,
                        className: 'w-40',
                    },
                    {
                        key: 'targetServerFilter',
                        label: __('Target Server'),
                        placeholder: __('Target Server'),
                        compactPlaceholder: __('Target'),
                        stackedPlaceholder: __('All Servers'),
                        options: options.targetServers,
                        value: values.targetServerFilter,
                        className: 'w-40',
                    },
                    {
                        key: 'statusFilter',
                        label: __('Status'),
                        placeholder: __('All Status'),
                        options: options.statuses,
                        value: values.statusFilter,
                        className: 'w-32',
                    },
                ]}
                onSelect={(key, value) => set(key as keyof Filters, value)}
                hasFilters={hasFilters}
                onClear={clear}
            >
                {can.create && (
                    <Button label={__('New Restore')} icon={PlusIcon} onClick={() => setRestoring({ mode: 'new' })} className="btn-primary btn-sm" />
                )}
            </FilteredIndexHeader>

            <Card shadow>
                <DataTable
                    columns={columns}
                    rows={restores}
                    rowKey={(restore) => restore.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['restores']}
                    rowClassName={(restore) =>
                        restore.status === 'failed' ? 'bg-error/5' : restore.status === 'running' ? 'bg-warning/5' : undefined
                    }
                    empty={
                        <div className="flex flex-col items-center justify-center py-12 text-center text-base-content">
                            <ArrowPathIcon className="mb-3 h-10 w-10 text-base-content/30" aria-hidden="true" />
                            {hasFilters ? (
                                <>
                                    <p className="font-medium">{__('No restores match your filters')}</p>
                                    <p className="mt-1 text-sm text-base-content/60">{__('Try clearing some filters to see more results.')}</p>
                                </>
                            ) : (
                                <>
                                    <p className="font-medium">{__('No restores yet')}</p>
                                    <p className="mt-1 text-sm text-base-content/60">
                                        {__('Trigger one from a snapshot or via the “New Restore” button.')}
                                    </p>
                                </>
                            )}
                        </div>
                    }
                    actions={(restore) => (
                        <div className="flex items-center justify-end gap-1">
                            {restore.rerun && (
                                <Button
                                    icon={ArrowPathIcon}
                                    tooltip={__('Re-run')}
                                    className="btn-ghost text-success btn-sm"
                                    onClick={() => setRestoring({ mode: 'new', rerun: restore.rerun ?? undefined })}
                                />
                            )}
                            <ViewLogsButton jobId={restore.job.id} onView={setLogsJobId} />
                            {restore.job.can.cancel && <CancelJobButton jobId={restore.job.id} restoreTarget={restore.restoreTarget} />}
                            {restore.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-sm"
                                    onClick={() => setDeleting(restore)}
                                />
                            )}
                        </div>
                    )}
                />
            </Card>

            <JobLogsModal jobId={logsJobId} onClose={() => setLogsJobId(null)} />

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete Restore')}
                message={__('Are you sure you want to delete this restore record?')}
                processing={processing}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            />

            <RestoreWizard request={restoring} onClose={() => setRestoring(null)} />
        </>
    );
}

RestoreIndex.layout = AppLayout;
