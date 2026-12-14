import { ArrowTopRightOnSquareIcon, MagnifyingGlassIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { store as visitServer } from '@/actions/App/Http/Controllers/Web/Configuration/CrossOrganizationServerVisitController';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { JobStatusIndicator, type DisplayStatus } from '@/components/job-status-indicator';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useDebouncedEffect } from '@/hooks/use-debounced';
import { usePartialQuery } from '@/hooks/use-partial-query';
import { __ } from '@/lib/i18n';
import type { Paginated } from '@/types';

export interface CrossOrganizationServerRow {
    id: string;
    name: string;
    databaseType: DatabaseTypeValue;
    organization: string;
    latestBackupStatus: DisplayStatus;
    latestBackupAgo: string | null;
}

interface CrossOrganizationServersModalProps {
    /** The page's `servers` prop, loaded by this dialog (absent until then). */
    servers: Paginated<CrossOrganizationServerRow> | null | undefined;
    onClose: () => void;
}

/**
 * Every database server of every organization with its latest backup, for
 * super admins, mounted while open. Searching and paging reload only the
 * page's `servers` prop.
 */
export function CrossOrganizationServersModal({ servers, onClose }: CrossOrganizationServersModalProps) {
    const [search, setSearch] = useState('');
    const [loaded, setLoaded] = useState(false);
    const [opening, setOpening] = useState<string | null>(null);

    const reloadServers = usePartialQuery(['servers']);
    const load = (term: string) => reloadServers(term === '' ? {} : { server_search: term }, { onFinish: () => setLoaded(true) });

    useEffect(() => {
        load('');
        // Load once, when the dialog opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useDebouncedEffect(() => load(search), [search], { skipMount: true });

    const columns: Column<CrossOrganizationServerRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            render: (server) => (
                <div className="flex items-center gap-2">
                    <DatabaseTypeIcon type={server.databaseType} className="h-5 w-5 shrink-0" />
                    <span className="font-medium">{server.name}</span>
                </div>
            ),
        },
        { key: 'organization', label: __('Organization'), render: (server) => server.organization },
        {
            key: 'latest_backup',
            label: __('Last backup'),
            render: (server) => (
                <div className="flex items-center gap-2">
                    <JobStatusIndicator status={server.latestBackupStatus} />
                    {server.latestBackupAgo && <span className="text-xs text-base-content/60">{server.latestBackupAgo}</span>}
                </div>
            ),
        },
    ];

    return (
        <Modal
            open
            onClose={onClose}
            title={__('Servers across organizations')}
            subtitle={__('Every database server and its latest backup, regardless of organization.')}
            boxClassName="max-w-3xl w-11/12"
        >
            <div className="mb-4">
                <Input
                    aria-label={__('Search...')}
                    placeholder={__('Search...')}
                    icon={MagnifyingGlassIcon}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onClear={() => setSearch('')}
                />
            </div>

            {loaded && !servers ? (
                <Alert
                    icon={XCircleIcon}
                    className="alert-error"
                    title={__('The servers could not be loaded.')}
                    actions={
                        <Button
                            label={__('Retry')}
                            className="btn-sm"
                            onClick={() => {
                                setLoaded(false);
                                load(search);
                            }}
                        />
                    }
                />
            ) : loaded && servers ? (
                <DataTable
                    columns={columns}
                    rows={servers}
                    rowKey={(server) => server.id}
                    only={['servers']}
                    empty={search !== '' ? __('No database servers found matching your search.') : __('No database servers yet.')}
                    actions={(server) => (
                        <Button
                            icon={ArrowTopRightOnSquareIcon}
                            tooltip={__('Open in its organization')}
                            className="btn-ghost btn-xs"
                            loading={opening === server.id}
                            onClick={() =>
                                router.visit(visitServer(server.id), { onStart: () => setOpening(server.id), onFinish: () => setOpening(null) })
                            }
                        />
                    )}
                />
            ) : (
                <div className="flex justify-center py-8">
                    <Spinner />
                </div>
            )}
        </Modal>
    );
}
