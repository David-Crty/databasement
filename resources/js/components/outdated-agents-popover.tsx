import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

import { Popover } from '@/components/ui/popover';
import { __, trans_choice } from '@/lib/i18n';
import type { OutdatedAgent } from '@/types';

/**
 * The warning next to "Agents" in the sidebar, listing the agents older than
 * the server on hover or focus.
 */
export function OutdatedAgentsPopover({ agents, serverVersion }: { agents: OutdatedAgent[]; serverVersion: string | null }) {
    const title = trans_choice(':count agent needs an update|:count agents need an update', agents.length);

    return (
        <span className="sidebar-hideable absolute top-1/2 right-3 -translate-y-1/2">
            <Popover
                trigger={<ExclamationTriangleIcon className="h-4 w-4 text-warning" aria-hidden="true" />}
                label={title}
                placement="right"
                className="w-64"
            >
                <div className="mb-2 font-semibold">{title}</div>
                <div className="mb-2 space-y-1">
                    {agents.map((agent) => (
                        <div key={agent.id} className="flex items-center justify-between gap-2">
                            <span className="truncate">{agent.name}</span>
                            <span className="shrink-0 font-mono text-base-content/70">{agent.version}</span>
                        </div>
                    ))}
                </div>
                {serverVersion && <div className="text-base-content/70">{__('Server runs :version', { version: serverVersion })}</div>}
            </Popover>
        </span>
    );
}
