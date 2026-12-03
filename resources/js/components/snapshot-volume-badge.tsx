import { VOLUME_TYPE_ICONS, type VolumeTypeValue } from '@/components/volume-type-icon';
import { cn } from '@/lib/cn';

export interface SnapshotVolume {
    name: string;
    type: VolumeTypeValue;
    state: 'stored' | 'pending' | 'failed' | 'missing';
    tooltip: string;
}

const STATE_CLASS: Record<SnapshotVolume['state'], string> = {
    stored: 'badge-ghost',
    pending: 'badge-ghost opacity-60',
    failed: 'badge-error',
    missing: 'badge-warning',
};

/**
 * A volume a snapshot is stored on, coloured by the state of that copy.
 */
export function SnapshotVolumeBadge({ volume }: { volume: SnapshotVolume }) {
    const Icon = VOLUME_TYPE_ICONS[volume.type];

    return (
        <span className={cn('badge cursor-help gap-1 badge-xs', STATE_CLASS[volume.state])} title={volume.tooltip}>
            <Icon className="h-3 w-3" aria-hidden="true" />
            {volume.name}
        </span>
    );
}
