import { ClockIcon, SignalIcon, SignalSlashIcon } from '@heroicons/react/24/outline';

import { Badge } from '@/components/ui/badge';
import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/** `Agent::connectionStatus()`. */
export type AgentStatus = 'online' | 'offline' | 'never';

function appearance(status: AgentStatus): [className: string, icon: IconComponent, label: string] {
    switch (status) {
        case 'online':
            return ['badge-success', SignalIcon, __('Online')];
        case 'offline':
            return ['badge-error', SignalSlashIcon, __('Offline')];
        default:
            return ['badge-ghost', ClockIcon, __('Never connected')];
    }
}

export function AgentStatusIndicator({ status, label, className }: { status: AgentStatus; label?: string; className?: string }) {
    const [badgeClass, icon, defaultLabel] = appearance(status);

    return <Badge value={label ?? defaultLabel} icon={icon} className={cn(badgeClass, 'gap-1 badge-sm whitespace-nowrap', className)} />;
}
