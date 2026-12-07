import { PencilIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Volume/VolumeController';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { IndexHeader } from '@/components/index-header';
import { VolumeTypeBadge, type VolumeTypeValue } from '@/components/volume-type-icon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { useIndexFilters } from '@/hooks/use-index-filters';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { create, edit } from '@/routes/volumes';
import type { IndexFilters, Paginated } from '@/types';

export interface VolumeRow {
    id: string;
    name: string;
    type: VolumeTypeValue;
    typeLabel: string;
    configSummary: { label: string; value: string }[];
    usage: { used: string; limitGb: string | null; full: boolean };
    createdAt: string | null;
    createdAgo: string | null;
    exclusiveSnapshotsCount: number;
    hasSnapshotFiles: boolean;
    can: { update: boolean; delete: boolean };
}

export interface Props {
    volumes: Paginated<VolumeRow>;
    filters: IndexFilters;
    can: { create: boolean };
}

export default function VolumeIndex({ volumes, filters, can }: Props) {
    const { values, set, sort, toggleSort, clear } = useIndexFilters(filters, ['volumes']);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const deleting = volumes.data.find((volume) => volume.id === deletingId) ?? null;
    const [keepFiles, setKeepFiles] = useState(false);
    const [processing, setProcessing] = useState(false);

    const columns: Column<VolumeRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            sortable: true,
            className: 'w-64',
            render: (volume) => <div className="table-cell-primary">{volume.name}</div>,
        },
        {
            key: 'type',
            label: __('Type'),
            sortable: true,
            className: 'w-32',
            render: (volume) => <VolumeTypeBadge type={volume.type} label={volume.typeLabel} />,
        },
        {
            key: 'config',
            label: __('Configuration'),
            render: (volume) =>
                volume.configSummary.map((line, index) => (
                    <div key={line.label} className={cn('text-sm', index > 0 && 'text-base-content/70')}>
                        {volume.configSummary.length > 1 && `${line.label}: `}
                        {line.value}
                    </div>
                )),
        },
        {
            key: 'usage',
            label: __('Usage'),
            className: 'w-40',
            render: (volume) => (
                <>
                    <div className={cn('table-cell-primary', volume.usage.full && 'text-warning')}>{volume.usage.used}</div>
                    {volume.usage.limitGb !== null && (
                        <div className="text-sm text-base-content/70">
                            {__('Limit')}: {volume.usage.limitGb} GB
                        </div>
                    )}
                </>
            ),
        },
        {
            key: 'created_at',
            label: __('Created'),
            sortable: true,
            className: 'w-40',
            render: (volume) => (
                <>
                    <div className="table-cell-primary">{volume.createdAt}</div>
                    <div className="text-sm text-base-content/70">{volume.createdAgo}</div>
                </>
            ),
        },
    ];

    const confirmDelete = () => {
        if (!deleting) {
            return;
        }

        const deletedId = deleting.id;

        router.visit(destroy(deletedId), {
            data: { keep_files: keepFiles },
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeletingId((current) => (current === deletedId ? null : current));
            },
        });
    };

    return (
        <>
            <Head title={__('Volumes')} />

            <IndexHeader title={__('Volumes')} search={values.search} onSearch={(value) => set('search', value)} onClear={clear}>
                {can.create && <Button label={__('Add Volume')} href={create.url()} icon={PlusIcon} className="btn-primary btn-sm" />}
            </IndexHeader>

            <Card shadow>
                <DataTable
                    columns={columns}
                    rows={volumes}
                    rowKey={(volume) => volume.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['volumes']}
                    empty={
                        values.search ? (
                            __('No volumes found matching your search.')
                        ) : (
                            <>
                                {__('No volumes yet.')}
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
                    actions={(volume) => (
                        <div className="flex justify-end gap-2">
                            {volume.can.update && (
                                <Button
                                    icon={PencilIcon}
                                    href={edit.url(volume.id)}
                                    tooltip={__('Edit')}
                                    aria-label={__('Edit')}
                                    className="btn-ghost btn-sm"
                                />
                            )}
                            {volume.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-sm"
                                    onClick={() => {
                                        setKeepFiles(false);
                                        setDeletingId(volume.id);
                                        router.reload({ only: ['volumes'] });
                                    }}
                                />
                            )}
                        </div>
                    )}
                />
            </Card>

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete Volume')}
                message={__('Are you sure you want to delete this volume? This action cannot be undone.')}
                snapshotCount={deleting?.exclusiveSnapshotsCount ?? 0}
                keepFiles={deleting?.hasSnapshotFiles ? { checked: keepFiles, onChange: setKeepFiles } : undefined}
                processing={processing}
                onConfirm={confirmDelete}
                onClose={() => setDeletingId(null)}
            />
        </>
    );
}

VolumeIndex.layout = AppLayout;
