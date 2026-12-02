import { ArrowTopRightOnSquareIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { store as visitServer } from '@/actions/App/Http/Controllers/Web/Configuration/CrossOrganizationServerVisitController';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { JobStatusIndicator, type DisplayStatus } from '@/components/job-status-indicator';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { __ } from '@/lib/i18n';
import type { Paginated } from '@/types';

const DEBOUNCE_MS = 300;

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
    const path = new URL(usePage().url, 'http://localhost').pathname;
    const [search, setSearch] = useState('');
    const [loaded, setLoaded] = useState(false);
    const [opening, setOpening] = useState<string | null>(null);
    const timer = useRef<number | undefined>(undefined);

    const load = (term: string) =>
        router.get(path, term === '' ? {} : { server_search: term }, {
            only: ['servers'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onFinish: () => setLoaded(true),
        });

    useEffect(() => {
        load('');
        // Load once, when the dialog opens; `load` only depends on the path.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const typeSearch = (term: string) => {
        setSearch(term);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => load(term), DEBOUNCE_MS);
    };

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
            className="backdrop-blur"
            boxClassName="max-w-3xl w-11/12"
        >
            <div className="mb-4">
                <Input
                    aria-label={__('Search...')}
                    placeholder={__('Search...')}
                    icon={MagnifyingGlassIcon}
                    value={search}
                    onChange={(event) => typeSearch(event.target.value)}
                    onClear={() => typeSearch('')}
                />
            </div>

            {loaded && servers ? (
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
                            className="tooltip-left btn-ghost btn-xs"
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
