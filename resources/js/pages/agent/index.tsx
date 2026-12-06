import { BookOpenIcon, ExclamationTriangleIcon, InformationCircleIcon, PencilIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Agent/AgentController';
import { AgentStatusIndicator, type AgentStatus } from '@/components/agent-status-indicator';
import { AgentVersionIndicator, type AgentVersion } from '@/components/agent-version-indicator';
import { AgentTokenModal } from '@/components/agent/agent-token-modal';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { IndexHeader } from '@/components/index-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { useIndexFilters } from '@/hooks/use-index-filters';
import AppLayout from '@/layouts/app-layout';
import { __, trans_choice } from '@/lib/i18n';
import { create, edit } from '@/routes/agents';
import type { IndexFilters, Paginated } from '@/types';
import { Badge } from '@/components/ui/badge';

export interface AgentRow {
    id: string;
    name: string;
    status: AgentStatus;
    version: AgentVersion;
    serverCount: number;
    lastHeartbeatAt: string | null;
    lastHeartbeatAgo: string | null;
    createdAt: string | null;
    createdAgo: string | null;
    can: { update: boolean; delete: boolean };
}

export interface Props {
    agents: Paginated<AgentRow>;
    filters: IndexFilters;
    can: { create: boolean };
}

export default function AgentIndex({ agents, filters, can }: Props) {
    const { values, set, sort, toggleSort, clear } = useIndexFilters(filters, ['agents']);
    const [deleting, setDeleting] = useState<AgentRow | null>(null);
    const [processing, setProcessing] = useState(false);

    const columns: Column<AgentRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            sortable: true,
            className: 'w-64',
            render: (agent) => <div className="table-cell-primary">{agent.name}</div>,
        },
        { key: 'status', label: __('Status'), className: 'w-32', render: (agent) => <AgentStatusIndicator status={agent.status} /> },
        { key: 'version', label: __('Version'), className: 'w-40', render: (agent) => <AgentVersionIndicator version={agent.version} /> },
        {
            key: 'servers',
            label: __('Servers'),
            className: 'w-32',
            render: (agent) => <Badge value={agent.serverCount} className="badge-ghost" />,
        },
        {
            key: 'last_heartbeat_at',
            label: __('Last Heartbeat'),
            sortable: true,
            className: 'w-48',
            render: (agent) =>
                agent.lastHeartbeatAt ? (
                    <>
                        <div className="table-cell-primary">{agent.lastHeartbeatAt}</div>
                        <div className="text-sm text-base-content/70">{agent.lastHeartbeatAgo}</div>
                    </>
                ) : (
                    <span className="text-base-content/50">{__('Never')}</span>
                ),
        },
        {
            key: 'created_at',
            label: __('Created'),
            sortable: true,
            className: 'w-40',
            render: (agent) => (
                <>
                    <div className="table-cell-primary">{agent.createdAt}</div>
                    <div className="text-sm text-base-content/70">{agent.createdAgo}</div>
                </>
            ),
        },
    ];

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

    return (
        <>
            <Head title={__('Agents')} />

            <IndexHeader
                title={__('Agents')}
                search={values.search}
                onSearch={(value) => set('search', value)}
                onClear={clear}
                below={
                    <Alert
                        icon={InformationCircleIcon}
                        className="mb-4 alert-vertical rounded-md alert-info sm:alert-horizontal"
                        actions={
                            <Button
                                label={__('Learn more')}
                                href="https://david-crty.github.io/databasement/user-guide/agents"
                                external
                                icon={BookOpenIcon}
                                className="btn-sm"
                            />
                        }
                    >
                        {__(
                            'Agents run on remote networks to back up database servers that are not directly accessible. They are optional, you only need them if your servers are behind a firewall or private network.',
                        )}
                    </Alert>
                }
            >
                {can.create && <Button label={__('Add Agent')} href={create.url()} icon={PlusIcon} className="btn-primary btn-sm" />}
            </IndexHeader>

            <Card shadow>
                <DataTable
                    columns={columns}
                    rows={agents}
                    rowKey={(agent) => agent.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['agents']}
                    empty={
                        values.search ? (
                            __('No agents found matching your search.')
                        ) : (
                            <>
                                {__('No agents yet.')}{' '}
                                {can.create && (
                                    <Link href={create.url()} className="link link-primary">
                                        {__('Create your first one.')}
                                    </Link>
                                )}
                            </>
                        )
                    }
                    actions={(agent) => (
                        <div className="flex justify-end gap-2">
                            {agent.can.update && (
                                <Button
                                    icon={PencilIcon}
                                    href={edit.url(agent.id)}
                                    tooltip={__('Edit')}
                                    aria-label={__('Edit')}
                                    className="btn-ghost btn-sm"
                                />
                            )}
                            {agent.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-sm"
                                    onClick={() => setDeleting(agent)}
                                />
                            )}
                        </div>
                    )}
                />
            </Card>

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete Agent')}
                message={__('Are you sure you want to delete this agent? This action cannot be undone.')}
                processing={processing}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            >
                {deleting && deleting.serverCount > 0 && (
                    <Alert icon={ExclamationTriangleIcon} className="mt-4 alert-warning">
                        {trans_choice(
                            ':count database server is assigned to this agent and will be unlinked.|:count database servers are assigned to this agent and will be unlinked.',
                            deleting.serverCount,
                        )}
                    </Alert>
                )}
            </DeleteConfirmationModal>

            <AgentTokenModal />
        </>
    );
}

AgentIndex.layout = AppLayout;
