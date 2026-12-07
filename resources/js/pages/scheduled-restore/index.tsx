import { CheckCircleIcon, ClockIcon, PauseCircleIcon, PencilIcon, PlayIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/ScheduledRestore/ScheduledRestoreController';
import { store as runNow } from '@/actions/App/Http/Controllers/Web/ScheduledRestore/ScheduledRestoreRunController';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { FilteredIndexHeader } from '@/components/filtered-index-header';
import { JobStatusIndicator, type DisplayStatus } from '@/components/job-status-indicator';
import { RestoreFlow, ServerDatabaseLabel } from '@/components/restore-flow';
import {
    ScheduledRestoreModal,
    type ScheduledRestoreEditing,
    type ScheduledRestoreFormOptions,
    type ScheduledRestoreValues,
} from '@/components/scheduled-restore/scheduled-restore-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { DataTable, type Column } from '@/components/ui/data-table';
import type { SelectOption } from '@/components/ui/select';
import { showToast } from '@/components/ui/toaster';
import { Tooltip } from '@/components/ui/tooltip';
import { useIndexFilters } from '@/hooks/use-index-filters';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index as restores } from '@/routes/restores';
import type { IndexFilters, Paginated } from '@/types';
import { Badge } from '@/components/ui/badge';

export interface ScheduledRestoreRow {
    id: string;
    name: string;
    enabled: boolean;
    source: { databaseName: string; databaseType: DatabaseTypeValue | null; server: { id: string; name: string } | null };
    target: { schemaName: string; databaseType: DatabaseTypeValue | null; server: { id: string; name: string } | null };
    schedule: { name: string; expression: string; translation: string } | null;
    lastRun: { status: DisplayStatus; ago: string; skipReason: string | null; restoreId: string | null } | null;
    form: ScheduledRestoreValues;
    can: { run: boolean; update: boolean; delete: boolean };
}

type Filters = { search: string; enabledFilter: string; sourceServerFilter: string; targetServerFilter: string; dbTypeFilter: string };

export interface Props {
    scheduledRestores: Paginated<ScheduledRestoreRow>;
    filters: IndexFilters<Filters>;
    options: { enabled: SelectOption[]; servers: SelectOption[]; types: SelectOption[] };
    form: ScheduledRestoreFormOptions;
    can: { create: boolean };
}

export default function ScheduledRestoreIndex({ scheduledRestores, filters, options, form, can }: Props) {
    const { values, set, sort, toggleSort, clear, hasFilters } = useIndexFilters(filters, ['scheduledRestores']);
    const [editing, setEditing] = useState<ScheduledRestoreEditing | null>(null);
    const [deleting, setDeleting] = useState<ScheduledRestoreRow | null>(null);
    const [runningDisabled, setRunningDisabled] = useState<ScheduledRestoreRow | null>(null);
    const [processing, setProcessing] = useState(false);

    const run = (scheduledRestore: ScheduledRestoreRow) => {
        router.visit(runNow(scheduledRestore.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            // A run the target rejects comes back as a validation error.
            onError: (errors) => {
                const message = Object.values(errors)[0];

                if (message) {
                    showToast({ type: 'error', message, description: null });
                }
            },
            onFinish: () => {
                setProcessing(false);
                setRunningDisabled(null);
            },
        });
    };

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

    const columns: Column<ScheduledRestoreRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            sortable: true,
            render: (scheduledRestore) => (
                <div className="flex items-center gap-2">
                    <Tooltip tip={scheduledRestore.enabled ? __('Enabled') : __('Disabled')}>
                        <Badge
                            className={scheduledRestore.enabled ? 'badge-success' : 'badge-ghost'}
                            aria-label={scheduledRestore.enabled ? __('Enabled') : __('Disabled')}
                        >
                            {scheduledRestore.enabled ? (
                                <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                                <PauseCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                        </Badge>
                    </Tooltip>
                    <div className="table-cell-primary">{scheduledRestore.name}</div>
                </div>
            ),
        },
        {
            key: 'flow',
            label: __('Source → Target'),
            render: (scheduledRestore) => (
                <RestoreFlow
                    source={
                        <ServerDatabaseLabel
                            type={scheduledRestore.source.databaseType}
                            label={scheduledRestore.source.databaseName}
                            server={scheduledRestore.source.server}
                            deletedLabel={__('(source deleted)')}
                        />
                    }
                    target={
                        <ServerDatabaseLabel
                            type={scheduledRestore.target.databaseType}
                            label={scheduledRestore.target.schemaName}
                            server={scheduledRestore.target.server}
                            deletedLabel={__('(target deleted)')}
                        />
                    }
                />
            ),
        },
        {
            key: 'backup_schedule',
            label: __('Schedule'),
            className: 'w-40',
            render: ({ schedule }) =>
                schedule ? (
                    <>
                        <div className="table-cell-primary">{schedule.name}</div>
                        <div className="font-mono text-xs text-base-content/60">{schedule.expression}</div>
                        <div className="text-xs text-base-content/50">{schedule.translation}</div>
                    </>
                ) : (
                    <span className="text-base-content/50">-</span>
                ),
        },
        {
            key: 'last_run',
            label: __('Last run'),
            className: 'w-48',
            render: ({ lastRun }) =>
                lastRun ? (
                    <div className="flex flex-col gap-1">
                        <JobStatusIndicator status={lastRun.status} />
                        <div className="text-xs text-base-content/60">{lastRun.ago}</div>
                        {lastRun.skipReason ? (
                            <div className="text-xs text-base-content/70">
                                <span className="font-medium">{__('Reason:')}</span> {lastRun.skipReason}
                            </div>
                        ) : (
                            lastRun.restoreId && (
                                <Tooltip tip={__('View restore')}>
                                    <Link
                                        href={restores.url({ query: { search: lastRun.restoreId } })}
                                        className="inline-block"
                                        aria-label={__('View restore')}
                                    >
                                        <kbd className="kbd cursor-pointer font-mono kbd-xs hover:text-primary">#{lastRun.restoreId.slice(-7)}</kbd>
                                    </Link>
                                </Tooltip>
                            )
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-base-content/50">
                        <ClockIcon className="h-4 w-4" aria-hidden="true" />
                        <span className="text-sm">{__('Never run')}</span>
                    </div>
                ),
        },
    ];

    return (
        <>
            <Head title={__('Scheduled Restores')} />

            <FilteredIndexHeader
                title={__('Scheduled Restores')}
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
                        options: options.servers,
                        value: values.sourceServerFilter,
                        className: 'w-40',
                    },
                    {
                        key: 'targetServerFilter',
                        label: __('Target Server'),
                        placeholder: __('Target Server'),
                        compactPlaceholder: __('Target'),
                        stackedPlaceholder: __('All Servers'),
                        options: options.servers,
                        value: values.targetServerFilter,
                        className: 'w-40',
                    },
                    {
                        key: 'enabledFilter',
                        label: __('Status'),
                        placeholder: __('Status'),
                        options: options.enabled,
                        value: values.enabledFilter,
                        className: 'w-32',
                    },
                ]}
                onSelect={(key, value) => set(key as keyof Filters, value)}
                hasFilters={hasFilters}
                onClear={clear}
            >
                {can.create && (
                    <Button
                        label={__('New Scheduled Restore')}
                        icon={PlusIcon}
                        onClick={() => setEditing({ id: null })}
                        className="btn-primary btn-sm"
                    />
                )}
            </FilteredIndexHeader>

            <Card shadow>
                <DataTable
                    columns={columns}
                    rows={scheduledRestores}
                    rowKey={(scheduledRestore) => scheduledRestore.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['scheduledRestores']}
                    empty={
                        hasFilters
                            ? __('No scheduled restores matching your filters.')
                            : __('No scheduled restores yet. Create one to refresh a target server on a recurring schedule.')
                    }
                    actions={(scheduledRestore) => (
                        <div className="flex justify-end gap-2">
                            {scheduledRestore.can.run && (
                                <Button
                                    icon={PlayIcon}
                                    tooltip={__('Run now')}
                                    className="btn-ghost btn-sm"
                                    onClick={() => (scheduledRestore.enabled ? run(scheduledRestore) : setRunningDisabled(scheduledRestore))}
                                />
                            )}
                            {scheduledRestore.can.update && (
                                <Button
                                    icon={PencilIcon}
                                    tooltip={__('Edit')}
                                    className="btn-ghost btn-sm"
                                    onClick={() => setEditing({ id: scheduledRestore.id, values: scheduledRestore.form })}
                                />
                            )}
                            {scheduledRestore.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-sm"
                                    onClick={() => setDeleting(scheduledRestore)}
                                />
                            )}
                        </div>
                    )}
                />
            </Card>

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete Scheduled Restore')}
                message={__('Are you sure you want to delete this scheduled restore?')}
                processing={processing}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            />

            <ConfirmModal
                open={runningDisabled !== null}
                title={__('Run Disabled Scheduled Restore')}
                message={__('This scheduled restore is disabled. Do you want to run it anyway?')}
                confirmLabel={__('Run anyway')}
                confirmClassName="btn-primary"
                processing={processing}
                onConfirm={() => runningDisabled && run(runningDisabled)}
                onClose={() => setRunningDisabled(null)}
            >
                <p className="mt-2 text-sm text-base-content/60">
                    {__('It stays disabled afterwards and will not run automatically on its schedule.')}
                </p>
            </ConfirmModal>

            <ScheduledRestoreModal editing={editing} options={form} onClose={() => setEditing(null)} />
        </>
    );
}

ScheduledRestoreIndex.layout = AppLayout;
