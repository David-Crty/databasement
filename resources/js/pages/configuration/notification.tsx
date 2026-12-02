import { PaperAirplaneIcon, PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Configuration/NotificationChannelController';
import { store as sendTest } from '@/actions/App/Http/Controllers/Web/Configuration/NotificationChannelTestController';
import { CardHeading } from '@/components/card-heading';
import { NotificationChannelModal, type NotificationChannelRow } from '@/components/configuration/notification-channel-modal';
import { NotificationChannelTypeBadge } from '@/components/configuration/notification-channel-type-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { DataTable, type Column } from '@/components/ui/data-table';
import type { SelectOption } from '@/components/ui/select';
import { configurationLayout } from '@/layouts/configuration-layout';
import { __ } from '@/lib/i18n';

export interface Props {
    channels: NotificationChannelRow[];
    types: SelectOption[];
    can: { manage: boolean };
}

export default function NotificationConfiguration({ channels, types, can }: Props) {
    const [editing, setEditing] = useState<NotificationChannelRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<NotificationChannelRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [testing, setTesting] = useState<string | null>(null);

    const columns: Column<NotificationChannelRow>[] = [
        { key: 'name', label: __('Name'), render: (channel) => <span className="font-medium">{channel.name}</span> },
        { key: 'type', label: __('Type'), render: (channel) => <NotificationChannelTypeBadge type={channel.type} label={channel.typeLabel} /> },
        { key: 'config', label: __('Configuration'), render: (channel) => <span className="text-sm text-base-content/60">{channel.summary}</span> },
    ];

    const test = (channel: NotificationChannelRow) =>
        router.visit(sendTest(channel.id), {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setTesting(channel.id),
            onFinish: () => setTesting(null),
        });

    return (
        <>
            <Head title={__('Configuration')} />

            <Card shadow className="min-w-0">
                <CardHeading
                    title={__('Notification Channels')}
                    subtitle={__('Assign channels per database server to receive alerts on backup and restore events.')}
                    docs="self-hosting/configuration/notification"
                >
                    {can.manage && (
                        <Button label={__('Add Channel')} icon={PlusIcon} className="btn-primary btn-sm" onClick={() => setEditing('new')} />
                    )}
                </CardHeading>

                <DataTable
                    columns={columns}
                    rows={channels}
                    rowKey={(channel) => channel.id}
                    empty={__('No notification channels configured.')}
                    actions={(channel) =>
                        can.manage && (
                            <div className="flex flex-nowrap justify-end gap-1">
                                <Button
                                    icon={PaperAirplaneIcon}
                                    tooltip={__('Test')}
                                    className="tooltip-left btn-ghost btn-xs"
                                    loading={testing === channel.id}
                                    onClick={() => test(channel)}
                                />
                                <Button
                                    icon={PencilSquareIcon}
                                    tooltip={__('Edit')}
                                    className="tooltip-left btn-ghost btn-xs"
                                    onClick={() => setEditing(channel)}
                                />
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="tooltip-left btn-ghost text-error btn-xs"
                                    onClick={() => setDeleting(channel)}
                                />
                            </div>
                        )
                    }
                />
            </Card>

            {editing && <NotificationChannelModal channel={editing === 'new' ? null : editing} types={types} onClose={() => setEditing(null)} />}

            <ConfirmModal
                open={deleting !== null}
                title={__('Delete Channel')}
                message={__('Are you sure you want to delete this notification channel? This action cannot be undone.')}
                confirmLabel={__('Delete')}
                processing={deleteProcessing}
                onConfirm={() =>
                    deleting &&
                    router.visit(destroy(deleting.id), {
                        preserveScroll: true,
                        onStart: () => setDeleteProcessing(true),
                        onFinish: () => {
                            setDeleteProcessing(false);
                            setDeleting(null);
                        },
                    })
                }
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

NotificationConfiguration.layout = configurationLayout<Props>(() => __('Manage notification channels for backup and restore events.'));
