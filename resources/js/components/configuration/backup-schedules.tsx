import { CalendarDaysIcon, CalendarIcon, PencilSquareIcon, PlusIcon, ServerStackIcon, TrashIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Configuration/BackupScheduleController';
import { CardHeading } from '@/components/card-heading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Popover } from '@/components/ui/popover';
import { __, trans_choice } from '@/lib/i18n';

import { BackupScheduleModal, type ScheduleDraft } from './backup-schedule-modal';

export interface BackupScheduleRow {
    id: string;
    name: string;
    expression: string;
    description: string;
    servers: { count: number; names: string };
    scheduledRestores: { count: number; names: string };
    /** Why the schedule cannot be deleted while something still runs on it. */
    deleteBlockedReason: string | null;
    can: { update: boolean; delete: boolean };
}

export function BackupSchedules({ schedules, canCreate }: { schedules: BackupScheduleRow[]; canCreate: boolean }) {
    const [editing, setEditing] = useState<ScheduleDraft | null>(null);
    const [deleting, setDeleting] = useState<BackupScheduleRow | null>(null);
    const [processing, setProcessing] = useState(false);

    const columns: Column<BackupScheduleRow>[] = [
        { key: 'name', label: __('Name'), render: (schedule) => <span className="font-medium">{schedule.name}</span> },
        {
            key: 'expression',
            label: __('Schedule'),
            render: (schedule) => (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="badge shrink-0 font-mono whitespace-nowrap badge-neutral">
                        <CalendarDaysIcon className="h-3 w-3" aria-hidden="true" />
                        {schedule.expression}
                    </span>
                    <span className="text-sm whitespace-nowrap text-base-content/60">{schedule.description}</span>
                </div>
            ),
        },
        {
            key: 'usage',
            label: __('Used by'),
            render: (schedule) => (
                <div className="flex flex-wrap items-center gap-2">
                    {schedule.servers.count > 0 && (
                        <Popover
                            className="max-w-64"
                            trigger={
                                <span className="badge cursor-default badge-outline whitespace-nowrap badge-info">
                                    <ServerStackIcon className="h-3 w-3" aria-hidden="true" />
                                    {trans_choice(':count server|:count servers', schedule.servers.count)}
                                </span>
                            }
                        >
                            {schedule.servers.names}
                        </Popover>
                    )}
                    {schedule.scheduledRestores.count > 0 && (
                        <Popover
                            className="max-w-64"
                            trigger={
                                <span className="badge cursor-default badge-outline whitespace-nowrap badge-info">
                                    <CalendarIcon className="h-3 w-3" aria-hidden="true" />
                                    {trans_choice(':count scheduled restore|:count scheduled restores', schedule.scheduledRestores.count)}
                                </span>
                            }
                        >
                            {schedule.scheduledRestores.names}
                        </Popover>
                    )}
                </div>
            ),
        },
    ];

    return (
        <Card shadow className="min-w-0">
            <CardHeading title={__('Backup Schedules')} subtitle={__('Define cron schedules that database servers can use for automated backups.')}>
                {canCreate && (
                    <Button
                        label={__('Add Schedule')}
                        icon={PlusIcon}
                        className="btn-primary btn-sm"
                        onClick={() => setEditing({ id: null, name: '', expression: '', description: null })}
                    />
                )}
            </CardHeading>

            <DataTable
                columns={columns}
                rows={schedules}
                rowKey={(schedule) => schedule.id}
                empty={__('No backup schedules defined.')}
                actions={(schedule) => (
                    <div className="flex flex-nowrap justify-end gap-1">
                        {schedule.can.update && (
                            <Button
                                icon={PencilSquareIcon}
                                tooltip={__('Edit')}
                                className="tooltip-left btn-ghost btn-xs"
                                onClick={() => setEditing(schedule)}
                            />
                        )}
                        {schedule.can.delete && (
                            <Button
                                icon={TrashIcon}
                                tooltip={__('Delete')}
                                className="tooltip-left btn-ghost text-error btn-xs"
                                onClick={() => setDeleting(schedule)}
                            />
                        )}
                    </div>
                )}
            />

            {editing && <BackupScheduleModal schedule={editing} onClose={() => setEditing(null)} />}

            <ConfirmModal
                open={deleting !== null}
                title={__('Delete Schedule')}
                message={__('Are you sure you want to delete this backup schedule? This action cannot be undone.')}
                confirmLabel={__('Delete')}
                blockedReason={deleting?.deleteBlockedReason ?? undefined}
                processing={processing}
                onConfirm={() =>
                    deleting &&
                    router.visit(destroy(deleting.id), {
                        preserveScroll: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => {
                            setProcessing(false);
                            setDeleting(null);
                        },
                    })
                }
                onClose={() => setDeleting(null)}
            />
        </Card>
    );
}
