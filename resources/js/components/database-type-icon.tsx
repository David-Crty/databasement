import firebirdSvg from '../../svg/devicons/firebird.svg?raw';
import mongodbSvg from '../../svg/devicons/mongodb.svg?raw';
import mssqlSvg from '../../svg/devicons/microsoftsqlserver.svg?raw';
import mysqlSvg from '../../svg/devicons/mysql.svg?raw';
import postgresqlSvg from '../../svg/devicons/postgresql.svg?raw';
import redisSvg from '../../svg/devicons/redis.svg?raw';
import sqliteSvg from '../../svg/devicons/sqlite.svg?raw';
import { SvgIcon } from '@/components/ui/svg-icon';
import { cn } from '@/lib/cn';

export type DatabaseTypeValue = 'mysql' | 'postgres' | 'sqlite' | 'redis' | 'mongodb' | 'mssql' | 'firebird';

const ICONS: Record<DatabaseTypeValue, string> = {
    mysql: mysqlSvg,
    postgres: postgresqlSvg,
    sqlite: sqliteSvg,
    redis: redisSvg,
    mongodb: mongodbSvg,
    mssql: mssqlSvg,
    firebird: firebirdSvg,
};

/**
 * The logo of a database type (`DatabaseType::icon()` on the PHP side).
 */
export function DatabaseTypeIcon({ type, className }: { type: DatabaseTypeValue; className?: string }) {
    return <SvgIcon svg={ICONS[type]} className={cn('h-6 w-6', className)} />;
}
