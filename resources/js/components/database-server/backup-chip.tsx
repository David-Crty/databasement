import { ArchiveBoxIcon, CircleStackIcon, ClockIcon } from '@heroicons/react/24/outline';

import type { BackupConfiguration } from '@/components/database-server/backup-configuration';
import { BackupIcon } from '@/components/database-server/backup-icons';
import { Button } from '@/components/ui/button';
import { VOLUME_TYPE_ICONS } from '@/components/volume-type-icon';
import { __ } from '@/lib/i18n';

/**
 * A backup configuration in one line of the servers list: schedule, volume,
 * databases and retention, with its own "Backup now" when allowed.
 */
export function BackupChip({ backup, onRun }: { backup: BackupConfiguration; onRun?: () => void }) {
    const VolumeIcon = backup.volumeType ? VOLUME_TYPE_ICONS[backup.volumeType] : null;

    return (
        <div className="flex min-w-0 items-center gap-1.5 rounded-md border border-base-300 bg-base-200/60 px-2 py-1.5" title={backup.label}>
            <span className="min-w-0 shrink truncate text-xs font-semibold text-base-content">
                <ClockIcon className="inline h-3 w-3 text-primary/80" aria-hidden="true" /> {backup.chip.schedule}
            </span>
            <span className="min-w-0 shrink truncate text-xs font-semibold text-base-content max-sm:hidden">
                <span className="text-[0.625rem] text-base-content/30">→</span>{' '}
                {VolumeIcon && <VolumeIcon className="inline h-3 w-3 text-primary/80" aria-hidden="true" />} {backup.chip.volume}
            </span>
            {backup.chip.databases && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-base-300/60 px-1.5 py-0.5 text-[0.625rem] leading-none font-medium text-base-content/60 max-md:hidden">
                    <CircleStackIcon className="h-2.5 w-2.5" aria-hidden="true" />
                    {backup.chip.databases}
                </span>
            )}
            {backup.chip.retention && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-info/10 px-1.5 py-0.5 text-[0.625rem] leading-none font-medium text-info max-md:hidden">
                    <ArchiveBoxIcon className="h-2.5 w-2.5" aria-hidden="true" />
                    {backup.chip.retention}
                </span>
            )}
            {onRun && (
                <Button
                    icon={BackupIcon}
                    tooltip={__('Backup now')}
                    aria-label={__('Backup now')}
                    className="-mr-1 ml-auto shrink-0 btn-ghost text-info btn-xs lg:tooltip-left"
                    onClick={onRun}
                />
            )}
        </div>
    );
}
