import { ArrowRightIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import type { DatabaseTypeValue } from '@/components/database-type-icon';
import { DatabaseTypeIcon } from '@/components/database-type-icon';
import { show as showServer } from '@/routes/database-servers';

/**
 * "Source → target" of a restore or scheduled restore.
 */
export function RestoreFlow({ source, target }: { source: ReactNode; target: ReactNode }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            {source}
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-base-content/40" aria-hidden="true" />
            {target}
        </div>
    );
}

interface ServerDatabaseLabelProps {
    type: DatabaseTypeValue | null;
    label: string;
    server: { id: string; name: string } | null;
    /** Shown instead when the server is gone. */
    deletedLabel: string;
    children?: ReactNode;
}

/**
 * A database with the server it lives on, linking to the server.
 */
export function ServerDatabaseLabel({ type, label, server, deletedLabel, children }: ServerDatabaseLabelProps) {
    if (!server) {
        return <span className="text-sm text-base-content/50 italic">{deletedLabel}</span>;
    }

    return (
        <div className="flex min-w-0 flex-1 items-center gap-2">
            {type && <DatabaseTypeIcon type={type} className="h-5 w-5" />}
            <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                    <span className="table-cell-primary truncate">{label}</span>
                    {children}
                </div>
                {/* The server page is still a Livewire page: a full page load. */}
                <a href={showServer.url(server.id)} className="block truncate text-xs text-base-content/60 hover:text-primary hover:underline">
                    {server.name}
                </a>
            </div>
        </div>
    );
}
