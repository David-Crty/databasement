import { ArrowUpCircleIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

import { Badge } from '@/components/ui/badge';
import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/** `Agent::versionStatus()`. */
export type AgentVersionStatus = 'current' | 'outdated' | 'legacy' | 'newer' | 'dev' | 'unknown' | 'never';

export interface AgentVersion {
    status: AgentVersionStatus;
    label: string;
    needsUpdate: boolean;
    serverVersion: string | null;
}

function appearance(status: AgentVersionStatus): [className: string, icon?: IconComponent] {
    switch (status) {
        case 'current':
            return ['badge-success badge-soft', CheckCircleIcon];
        case 'outdated':
        case 'legacy':
            return ['badge-warning badge-soft', ExclamationTriangleIcon];
        case 'newer':
            return ['badge-info badge-soft', ArrowUpCircleIcon];
        default:
            return ['badge-ghost'];
    }
}

/**
 * The agent's version against the server's, with what to do when it is behind.
 */
export function AgentVersionIndicator({ version }: { version: AgentVersion }) {
    if (version.status === 'never') {
        return <span className="text-base-content/50">—</span>;
    }

    const [badgeClass, icon] = appearance(version.status);
    const badge = (
        <Badge
            value={version.label}
            icon={icon}
            className={cn(badgeClass, 'gap-1 font-mono badge-sm whitespace-nowrap', version.needsUpdate && 'cursor-help')}
        />
    );

    return (
        <>
            {version.needsUpdate ? (
                <div className="tooltip" data-tip={__('Update the agent Docker image to the server version')}>
                    {badge}
                </div>
            ) : (
                badge
            )}
            {version.needsUpdate && version.serverVersion !== null ? (
                <div className="mt-1 text-sm text-base-content/70">{__('Server runs :version', { version: version.serverVersion })}</div>
            ) : (
                version.status === 'dev' && <div className="mt-1 text-sm text-base-content/70">{__('Development build')}</div>
            )}
        </>
    );
}
