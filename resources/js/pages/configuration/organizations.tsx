import {
    ArrowsPointingInIcon,
    ExclamationTriangleIcon,
    LockClosedIcon,
    PencilIcon,
    PlusIcon,
    ServerStackIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Configuration/OrganizationController';
import { CardHeading } from '@/components/card-heading';
import { CrossOrganizationServersModal, type CrossOrganizationServerRow } from '@/components/configuration/cross-organization-servers-modal';
import { OrganizationMergeModal, OrganizationNameModal } from '@/components/configuration/organization-modals';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Popover } from '@/components/ui/popover';
import { configurationLayout } from '@/layouts/configuration-layout';
import { __ } from '@/lib/i18n';
import type { Paginated } from '@/types';

export interface OrganizationRow {
    id: string;
    name: string;
    isDefault: boolean;
    usersCount: number;
    databaseServersCount: number;
    volumesCount: number;
    agentsCount: number;
    can: { update: boolean; delete: boolean };
}

export interface Props {
    organizations: OrganizationRow[];
    /** Loaded by the servers-across-organizations dialog; null for those without it. */
    servers?: Paginated<CrossOrganizationServerRow> | null;
    can: { create: boolean; viewServersAcrossOrganizations: boolean };
}

type Dialog = { kind: 'create' } | { kind: 'edit' | 'merge' | 'delete'; organization: OrganizationRow } | { kind: 'servers' };

export default function OrganizationsConfiguration({ organizations, servers, can }: Props) {
    const [dialog, setDialog] = useState<Dialog | null>(null);
    const [keepFiles, setKeepFiles] = useState(false);
    const [processing, setProcessing] = useState(false);
    const close = () => setDialog(null);
    const deleting = dialog?.kind === 'delete' ? dialog.organization : null;

    const columns: Column<OrganizationRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            render: (organization) => (
                <div className="flex items-center gap-2">
                    <span className="font-medium">{organization.name}</span>
                    {organization.isDefault && (
                        <Popover
                            trigger={<LockClosedIcon className="h-4 w-4 text-base-content/50" aria-hidden="true" />}
                            label={__('The default organization cannot be edited or deleted.')}
                        >
                            {__('The default organization cannot be edited or deleted.')}
                        </Popover>
                    )}
                </div>
            ),
        },
        { key: 'id', label: __('ID'), render: (organization) => <code className="text-xs">{organization.id}</code> },
        { key: 'users_count', label: __('Users'), render: (organization) => organization.usersCount },
        { key: 'database_servers_count', label: __('Servers'), render: (organization) => organization.databaseServersCount },
        { key: 'volumes_count', label: __('Volumes'), render: (organization) => organization.volumesCount },
        { key: 'agents_count', label: __('Agents'), render: (organization) => organization.agentsCount },
    ];

    return (
        <>
            <Head title={__('Configuration')} />

            <Card shadow className="min-w-0">
                <CardHeading
                    title={__('Organizations')}
                    subtitle={__('Organizations let you group users, servers, and volumes into isolated workspaces.')}
                    docs="user-guide/organizations"
                >
                    {can.viewServersAcrossOrganizations && (
                        <Button
                            label={__('Servers across organizations')}
                            icon={ServerStackIcon}
                            className="btn-outline btn-sm"
                            onClick={() => setDialog({ kind: 'servers' })}
                        />
                    )}
                    {can.create && (
                        <Button
                            label={__('New Organization')}
                            icon={PlusIcon}
                            className="btn-primary btn-sm"
                            onClick={() => setDialog({ kind: 'create' })}
                        />
                    )}
                </CardHeading>

                <DataTable
                    columns={columns}
                    rows={organizations}
                    rowKey={(organization) => organization.id}
                    empty={__('No organizations yet.')}
                    actions={(organization) => (
                        <div className="flex flex-nowrap justify-end gap-1">
                            {organization.can.update && (
                                <Button
                                    icon={PencilIcon}
                                    tooltip={__('Edit')}
                                    className="tooltip-left btn-ghost btn-xs"
                                    onClick={() => setDialog({ kind: 'edit', organization })}
                                />
                            )}
                            {organization.can.delete && (
                                <>
                                    <Button
                                        icon={ArrowsPointingInIcon}
                                        tooltip={__('Merge')}
                                        className="tooltip-left btn-ghost btn-xs"
                                        onClick={() => setDialog({ kind: 'merge', organization })}
                                    />
                                    <Button
                                        icon={TrashIcon}
                                        tooltip={__('Delete')}
                                        className="tooltip-left btn-ghost text-error btn-xs"
                                        onClick={() => {
                                            setKeepFiles(false);
                                            setDialog({ kind: 'delete', organization });
                                        }}
                                    />
                                </>
                            )}
                        </div>
                    )}
                />
            </Card>

            {dialog?.kind === 'servers' && <CrossOrganizationServersModal servers={servers} onClose={close} />}

            {dialog?.kind === 'create' && <OrganizationNameModal onClose={close} />}
            {dialog?.kind === 'edit' && <OrganizationNameModal organization={dialog.organization} onClose={close} />}
            {dialog?.kind === 'merge' && (
                <OrganizationMergeModal
                    organization={dialog.organization}
                    destinations={organizations
                        .filter((organization) => organization.id !== dialog.organization.id)
                        .map((organization) => ({ value: organization.id, label: organization.name }))}
                    onClose={close}
                />
            )}

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete Organization')}
                message=""
                keepFiles={{ checked: keepFiles, onChange: setKeepFiles }}
                processing={processing}
                onConfirm={() =>
                    deleting &&
                    router.visit(destroy(deleting.id), {
                        data: { keep_files: keepFiles },
                        preserveScroll: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => {
                            setProcessing(false);
                            close();
                        },
                    })
                }
                onClose={close}
            >
                <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                    {__('All servers, volumes, agents and snapshots in this organization will be permanently deleted. This action cannot be undone.')}
                </Alert>
            </DeleteConfirmationModal>
        </>
    );
}

OrganizationsConfiguration.layout = configurationLayout<Props>(() => __('Manage organizations and their resources.'));
