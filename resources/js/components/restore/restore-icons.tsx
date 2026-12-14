import clockHistorySvg from '../../../svg/bootstrap/clock-history.svg?raw';
import databaseFillDownSvg from '../../../svg/bootstrap/database-fill-down.svg?raw';
import { svgIcon } from '@/components/ui/svg-icon';

/** The restore icon (Bootstrap's database-fill-down). */
export const RestoreIcon = svgIcon(databaseFillDownSvg);

/** The scheduled restore icon (Bootstrap's clock-history). */
export const ScheduledRestoreIcon = svgIcon(clockHistorySvg);
