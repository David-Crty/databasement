import type { SVGProps } from 'react';

import clockHistorySvg from '../../../svg/bootstrap/clock-history.svg?raw';
import databaseFillDownSvg from '../../../svg/bootstrap/database-fill-down.svg?raw';
import { SvgIcon } from '@/components/ui/svg-icon';

/**
 * The restore icon (Bootstrap's database-fill-down), usable wherever an
 * `IconComponent` is expected (`<Button icon={RestoreIcon} />`).
 */
export function RestoreIcon({ className }: SVGProps<SVGSVGElement>) {
    return <SvgIcon svg={databaseFillDownSvg} className={className} />;
}

/**
 * The scheduled restore icon (Bootstrap's clock-history).
 */
export function ScheduledRestoreIcon({ className }: SVGProps<SVGSVGElement>) {
    return <SvgIcon svg={clockHistorySvg} className={className} />;
}
