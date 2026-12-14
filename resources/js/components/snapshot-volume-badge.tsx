import { VOLUME_TYPE_ICONS, type VolumeTypeValue } from '@/components/volume-type-icon';
import { cn } from '@/lib/cn';
import { Badge } from '@/components/ui/badge';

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

    return <Badge value={volume.name} icon={Icon} className={cn('cursor-help', STATE_CLASS[volume.state])} title={volume.tooltip} />;
}
