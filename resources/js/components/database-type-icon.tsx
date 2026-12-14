import firebirdSvg from '../../svg/devicons/firebird.svg?raw';
import mongodbSvg from '../../svg/devicons/mongodb.svg?raw';
import mssqlSvg from '../../svg/devicons/microsoftsqlserver.svg?raw';
import mysqlSvg from '../../svg/devicons/mysql.svg?raw';
import postgresqlSvg from '../../svg/devicons/postgresql.svg?raw';
import redisSvg from '../../svg/devicons/redis.svg?raw';
import sqliteSvg from '../../svg/devicons/sqlite.svg?raw';
import type { IconComponent } from '@/components/ui/icon';
import { svgIcon } from '@/components/ui/svg-icon';
import { cn } from '@/lib/cn';

export type DatabaseTypeValue = 'mysql' | 'postgres' | 'sqlite' | 'redis' | 'mongodb' | 'mssql' | 'firebird';

/** The logo of each type as an icon component (`icon={DATABASE_TYPE_ICONS[type]}`). */
export const DATABASE_TYPE_ICONS: Record<DatabaseTypeValue, IconComponent> = {
    mysql: svgIcon(mysqlSvg),
    postgres: svgIcon(postgresqlSvg),
    sqlite: svgIcon(sqliteSvg),
    redis: svgIcon(redisSvg),
    mongodb: svgIcon(mongodbSvg),
    mssql: svgIcon(mssqlSvg),
    firebird: svgIcon(firebirdSvg),
};

/**
 * The logo of a database type (`DatabaseType::icon()` on the PHP side).
 */
export function DatabaseTypeIcon({ type, className }: { type: DatabaseTypeValue; className?: string }) {
    const Icon = DATABASE_TYPE_ICONS[type];

    return <Icon className={cn('h-6 w-6', className)} />;
}
