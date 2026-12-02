import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';

import { index as restorableSnapshots } from '@/actions/App/Http/Controllers/Web/Restore/RestorableSnapshotController';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select, type SelectOption } from '@/components/ui/select';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import type { Paginated } from '@/types';

const SEARCH_DEBOUNCE_MS = 300;

/** A snapshot the wizard offers (RestorableSnapshotResource). */
export interface RestorableSnapshot {
    id: string;
    databaseName: string;
    databaseType: DatabaseTypeValue;
    serverName: string;
    comment: string | null;
    createdAt: string | null;
    createdAgo: string | null;
    size: string;
    preservesPrivileges: boolean;
    customFormat: boolean;
}

export interface RestoreTargetSummary {
    name: string;
    type: DatabaseTypeValue;
    typeLabel: string;
}

/** RestorableSnapshotController@index. */
type PickerPage = Paginated<RestorableSnapshot> & { target: RestoreTargetSummary | null; servers: SelectOption[]; types: SelectOption[] };

interface PickerQuery {
    target_server_id: string;
    database_type: string;
    server_id: string;
    search: string;
    page: number;
}

interface SnapshotPickerProps {
    /** Restoring onto this server: only snapshots of its type are offered. */
    targetServerId?: string;
    /** Reports the target once the first page names it. */
    onTarget?: (target: RestoreTargetSummary) => void;
    onSelect: (snapshot: RestorableSnapshot) => void;
}

/**
 * The paginated, filtered list of completed snapshots the wizard restores from.
 */
export function SnapshotPicker({ targetServerId, onTarget, onSelect }: SnapshotPickerProps) {
    const { run, processing } = useJsonAction<PickerQuery, PickerPage>(restorableSnapshots());
    const [query, setQuery] = useState<PickerQuery>({
        target_server_id: targetServerId ?? '',
        database_type: '',
        server_id: '',
        search: '',
        page: 1,
    });
    const [search, setSearch] = useState('');
    const [result, setResult] = useState<PickerPage | null>(null);
    const latest = useRef(0);

    useEffect(() => {
        const request = ++latest.current;

        run(query, {
            onSuccess: (page) => {
                if (request !== latest.current) {
                    return;
                }

                setResult(page);

                if (page.target) {
                    onTarget?.(page.target);
                }
            },
        }).catch(() => undefined);
        // `run` is rebuilt each render; the query is what matters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    useEffect(() => {
        if (search === query.search) {
            return;
        }

        const timer = window.setTimeout(() => setQuery((current) => ({ ...current, search, page: 1 })), SEARCH_DEBOUNCE_MS);

        return () => window.clearTimeout(timer);
    }, [search, query.search]);

    const filtered = query.search !== '' || query.server_id !== '' || query.database_type !== '';
    const snapshots = result?.data ?? [];

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
                {!targetServerId && (
                    <Select
                        aria-label={__('All Types')}
                        placeholder={__('All Types')}
                        options={result?.types ?? []}
                        value={query.database_type}
                        className="w-44"
                        // A server of the previous type would leave nothing to show.
                        onChange={(event) => setQuery((current) => ({ ...current, database_type: event.target.value, server_id: '', page: 1 }))}
                    />
                )}
                <Select
                    aria-label={__('All Servers')}
                    placeholder={__('All Servers')}
                    options={result?.servers ?? []}
                    value={query.server_id}
                    className="w-48"
                    onChange={(event) => setQuery((current) => ({ ...current, server_id: event.target.value, page: 1 }))}
                />
                <Input
                    placeholder={__('Search database...')}
                    aria-label={__('Search database...')}
                    value={search}
                    icon={MagnifyingGlassIcon}
                    onChange={(event) => setSearch(event.target.value)}
                    onClear={() => setSearch('')}
                    className="flex-1"
                />
            </div>

            <hr className="my-2 border-t-[length:var(--border)] border-base-content/10" />

            <div className={cn('transition-opacity duration-200', processing && 'pointer-events-none opacity-60')}>
                {result && snapshots.length === 0 ? (
                    <div className="rounded-lg border border-base-300 p-4 text-center">
                        <p className="opacity-70">
                            {filtered ? __('No snapshots found matching your filters.') : __('No compatible snapshots found.')}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="max-h-80 space-y-1 overflow-y-auto">
                            {snapshots.map((snapshot) => (
                                <button
                                    key={snapshot.id}
                                    type="button"
                                    className="block w-full cursor-pointer rounded-lg border border-base-300 px-3 py-2 text-left hover:bg-base-200"
                                    onClick={() => onSelect(snapshot)}
                                >
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                            <div className="text-sm">
                                                <span className="opacity-50">{__('Database:')}</span>{' '}
                                                <span className="font-medium">{snapshot.databaseName}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5 text-xs">
                                                <span className="opacity-50">{__('Server:')}</span>
                                                <DatabaseTypeIcon type={snapshot.databaseType} className="h-3.5 w-3.5" />
                                                <span className="opacity-70">{snapshot.serverName}</span>
                                            </div>
                                            {snapshot.comment && (
                                                <div className="truncate text-xs opacity-60" title={snapshot.comment}>
                                                    {snapshot.comment}
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-0.5 sm:text-right">
                                            <div className="flex flex-wrap items-center gap-x-2 text-xs opacity-60 sm:flex-nowrap sm:justify-end sm:whitespace-nowrap">
                                                <span>{snapshot.createdAt}</span>
                                                <span className="opacity-50">({snapshot.createdAgo})</span>
                                                <span className="opacity-50">&bull;</span>
                                                <span>{snapshot.size}</span>
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                        {result && (
                            <div className="pt-2">
                                <Pagination meta={result.meta} onPage={(page) => setQuery((current) => ({ ...current, page }))} />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
