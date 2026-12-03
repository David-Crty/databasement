import {
    AdjustmentsHorizontalIcon,
    CommandLineIcon,
    CpuChipIcon,
    CubeIcon,
    DocumentIcon,
    DocumentTextIcon,
    IdentificationIcon,
    KeyIcon,
    LockClosedIcon,
    ShieldCheckIcon,
    WifiIcon,
} from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { AgentStatusIndicator } from '@/components/agent-status-indicator';
import { DatabaseTypeIcon } from '@/components/database-type-icon';
import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import type { ServerDetails } from './types';

/**
 * How the app reaches the server.
 */
export function ConnectionCard({ server }: { server: ServerDetails }) {
    return (
        <div className="card overflow-hidden bg-base-100 shadow-sm card-border">
            <div className="flex items-center gap-2.5 border-b border-base-200 px-4 py-3">
                <DatabaseTypeIcon type={server.type} className="h-4 w-4" />
                <h2 className="text-sm font-semibold">{__('Connection')}</h2>
            </div>
            <ul className="list">
                {server.type === 'sqlite' ? (
                    <DetailRow icon={DocumentIcon} label={__('Database files')}>
                        <div className="font-mono text-sm break-all">
                            {server.databaseFiles.map((path) => (
                                <div key={path}>{path}</div>
                            ))}
                        </div>
                    </DetailRow>
                ) : (
                    <>
                        <DetailRow icon={WifiIcon} label={__('Host / Port')}>
                            <div className="font-mono text-sm">
                                {server.host}
                                <span className="opacity-50">:{server.port}</span>
                            </div>
                        </DetailRow>
                        {server.username && (
                            <DetailRow icon={KeyIcon} label={__('Username')}>
                                <div className="font-mono text-sm">{server.username}</div>
                            </DetailRow>
                        )}
                        <DetailRow icon={LockClosedIcon} label={__('Password')}>
                            <div className="font-mono text-sm tracking-widest opacity-60">{server.hasPassword ? '••••••••' : '—'}</div>
                        </DetailRow>
                        {server.ssl !== null && (
                            <DetailRow icon={ShieldCheckIcon} label={__('SSL')}>
                                <div className={cn('text-xs font-medium', server.ssl ? 'text-success' : 'opacity-60')}>
                                    {server.ssl ? __('Enabled') : __('Disabled')}
                                </div>
                            </DetailRow>
                        )}
                        {server.authSource && (
                            <DetailRow icon={IdentificationIcon} label={__('Authentication DB')}>
                                <div className="font-mono text-sm">{server.authSource}</div>
                            </DetailRow>
                        )}
                    </>
                )}
            </ul>
        </div>
    );
}

/**
 * The dump options, when they differ from the defaults.
 */
export function DumpCard({ server }: { server: ServerDetails }) {
    if (!server.dumpFlags && server.dumpFormat !== 'custom') {
        return null;
    }

    return (
        <DetailCard icon={CommandLineIcon} title={__('Dump configuration')}>
            <ul className="list">
                {server.dumpFormat !== null && (
                    <DetailRow icon={DocumentTextIcon} label={__('Format')}>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {server.dumpFormat === 'custom' ? (
                                <span className="badge gap-1.5 badge-info">
                                    <CubeIcon className="h-3 w-3" aria-hidden="true" />
                                    {__('Custom (pg_restore)')}
                                </span>
                            ) : (
                                <span className="badge gap-1.5 badge-ghost">
                                    <DocumentIcon className="h-3 w-3" aria-hidden="true" />
                                    {__('Plain SQL (psql -f)')}
                                </span>
                            )}
                        </div>
                    </DetailRow>
                )}
                {server.dumpFlags && (
                    <DetailRow icon={AdjustmentsHorizontalIcon} label={__('Extra flags')}>
                        <code className="mt-1 inline-block rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs break-all">{server.dumpFlags}</code>
                    </DetailRow>
                )}
            </ul>
        </DetailCard>
    );
}

/**
 * The agent that runs the server's jobs, and when it was last heard from.
 */
export function AgentCard({ agent }: { agent: NonNullable<ServerDetails['agent']> }) {
    return (
        <DetailCard icon={CpuChipIcon} title={__('Agent')}>
            <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{agent.name}</span>
                    <AgentStatusIndicator status={agent.status} />
                </div>
                {agent.lastHeartbeatAgo && <p className="text-xs opacity-60">{__('Last heartbeat :time', { time: agent.lastHeartbeatAgo })}</p>}
            </div>
        </DetailCard>
    );
}

function DetailCard({ icon: Icon, title, children }: { icon: IconComponent; title: string; children: ReactNode }) {
    return (
        <div className="card overflow-hidden bg-base-100 shadow-sm card-border">
            <div className="flex items-center gap-2.5 border-b border-base-200 px-4 py-3">
                <Icon className="h-4 w-4 opacity-60" aria-hidden="true" />
                <h2 className="text-sm font-semibold">{title}</h2>
            </div>
            {children}
        </div>
    );
}

function DetailRow({ icon: Icon, label, children }: { icon: IconComponent; label: string; children: ReactNode }) {
    return (
        <li className="list-row">
            <Icon className="h-4 w-4 opacity-60" aria-hidden="true" />
            <div className="min-w-0">
                <div className="text-xs font-semibold uppercase opacity-60">{label}</div>
                {children}
            </div>
        </li>
    );
}
