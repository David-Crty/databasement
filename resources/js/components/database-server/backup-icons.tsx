import type { SVGProps } from 'react';

import databaseFillUpSvg from '../../../svg/bootstrap/database-fill-up.svg?raw';
import hddSvg from '../../../svg/bootstrap/hdd.svg?raw';
import { SvgIcon } from '@/components/ui/svg-icon';

/**
 * The "Backup now" icon (Bootstrap's database-fill-up), usable wherever an
 * `IconComponent` is expected.
 */
export function BackupIcon({ className }: SVGProps<SVGSVGElement>) {
    return <SvgIcon svg={databaseFillUpSvg} className={className} />;
}

/**
 * A disk (Bootstrap's hdd), next to a storage size.
 */
export function DiskIcon({ className }: SVGProps<SVGSVGElement>) {
    return <SvgIcon svg={hddSvg} className={className} />;
}
