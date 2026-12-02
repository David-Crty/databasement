import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useRef, useState } from 'react';

import { __, trans_choice } from '@/lib/i18n';
import type { OutdatedAgent } from '@/types';

/**
 * The warning next to "Agents" in the sidebar, listing the agents older than
 * the server on hover or focus.
 */
export function OutdatedAgentsPopover({ agents, serverVersion }: { agents: OutdatedAgent[]; serverVersion: string | null }) {
    const trigger = useRef<HTMLButtonElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

    const show = () => {
        window.clearTimeout(timer.current);
        const rect = trigger.current?.getBoundingClientRect();

        if (rect) {
            setPosition({ top: rect.top, left: rect.right + 8 });
        }
    };
    const hide = () => {
        timer.current = window.setTimeout(() => setPosition(null), 200);
    };
    const title = trans_choice(':count agent needs an update|:count agents need an update', agents.length);

    return (
        <span className="mary-hideable absolute top-1/2 right-3 -translate-y-1/2">
            <button
                ref={trigger}
                type="button"
                className="flex cursor-help"
                aria-label={title}
                onMouseEnter={show}
                onMouseLeave={hide}
                onFocus={show}
                onBlur={hide}
            >
                <ExclamationTriangleIcon className="h-4 w-4 text-warning" aria-hidden="true" />
            </button>
            {position && (
                <div
                    role="tooltip"
                    onMouseEnter={show}
                    onMouseLeave={hide}
                    className="fixed z-50 m-0 w-64 rounded-md border border-base-content/10 bg-base-100 p-3 text-sm shadow-xl"
                    style={{ top: position.top, left: position.left }}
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
                </div>
            )}
        </span>
    );
}
