import type { ComponentType } from 'react';

import type { DatabaseTypeValue } from '@/components/database-type-icon';

import { ClientServerConnection } from './client-server';
import type { ConnectionProps } from './connection-props';
import { MongodbConnection } from './mongodb';
import { MysqlConnection } from './mysql';
import { PostgresConnection } from './postgres';
import { RedisConnection } from './redis';

/**
 * SQLite has no connection fields: its databases are the file paths of the
 * backup configurations.
 */
function SqliteConnection() {
    return null;
}

/**
 * The connection fields of each database type, as the volume form maps its
 * connectors.
 */
export const CONNECTIONS: Record<DatabaseTypeValue, ComponentType<ConnectionProps>> = {
    mysql: MysqlConnection,
    postgres: PostgresConnection,
    sqlite: SqliteConnection,
    redis: RedisConnection,
    mongodb: MongodbConnection,
    mssql: ClientServerConnection,
    firebird: ClientServerConnection,
};

export type { ConnectionProps };
