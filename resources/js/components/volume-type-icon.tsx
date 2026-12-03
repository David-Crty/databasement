import { ArrowUpTrayIcon, CloudArrowUpIcon, CloudIcon, FolderIcon, LockClosedIcon, ServerIcon, ServerStackIcon } from '@heroicons/react/24/outline';

import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';

export type VolumeTypeValue = 'local' | 's3' | 'sftp' | 'ftp' | 'azure' | 'smb' | 'gdrive';

export const VOLUME_TYPE_ICONS: Record<VolumeTypeValue, IconComponent> = {
    local: FolderIcon,
    s3: CloudIcon,
    sftp: LockClosedIcon,
    ftp: ArrowUpTrayIcon,
    azure: ServerStackIcon,
    smb: ServerIcon,
    gdrive: CloudArrowUpIcon,
};

/**
 * A volume type's label with its icon, as in the volume and snapshot lists.
 */
export function VolumeTypeBadge({ type, label, className }: { type: VolumeTypeValue; label: string; className?: string }) {
    const Icon = VOLUME_TYPE_ICONS[type];

    return (
        <span className={cn('badge whitespace-nowrap', className)}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
        </span>
    );
}
