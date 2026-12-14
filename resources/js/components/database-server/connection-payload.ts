import type { ServerFormData } from './types';

export interface ConnectionPayload {
    server_id: string;
    database_type: string;
    host: string;
    port: string;
    username: string;
    password: string;
    auth_source: string;
    srv_enabled: boolean;
    connection_options: string;
    ssl_enabled: boolean;
    connection_database: string;
    dump_format: string;
    dump_privileges: boolean;
    dump_flags: string;
    agent_id: string;
    ssh_enabled: boolean;
    ssh_config_mode: string;
    ssh_config_id: string;
    ssh_host: string;
    ssh_port: string;
    ssh_username: string;
    ssh_auth_type: string;
    ssh_compression: boolean;
    ssh_password: string;
    ssh_private_key: string;
    ssh_key_passphrase: string;
    database_paths: string[];
}

/**
 * The connection the form holds, as its JSON calls send it (connection and
 * SSH tests, database list, dump preview). On the edit page the server id
 * lets blank secrets fall back to the stored ones.
 */
export function connectionPayload(data: ServerFormData, serverId: string | undefined): ConnectionPayload {
    return {
        server_id: serverId ?? '',
        database_type: data.database_type,
        host: data.host,
        port: data.port,
        username: data.username,
        password: data.password,
        auth_source: data.auth_source,
        srv_enabled: data.srv_enabled,
        connection_options: data.connection_options,
        ssl_enabled: data.ssl_enabled,
        connection_database: data.connection_database,
        dump_format: data.dump_format,
        dump_privileges: data.dump_privileges,
        dump_flags: data.dump_flags,
        agent_id: data.use_agent ? (data.agent_id ?? '') : '',
        ssh_enabled: data.ssh_enabled,
        ssh_config_mode: data.ssh_config_mode,
        ssh_config_id: data.ssh_config_id ?? '',
        ssh_host: data.ssh_host,
        ssh_port: data.ssh_port,
        ssh_username: data.ssh_username,
        ssh_auth_type: data.ssh_auth_type,
        ssh_compression: data.ssh_compression,
        ssh_password: data.ssh_password,
        ssh_private_key: data.ssh_private_key,
        ssh_key_passphrase: data.ssh_key_passphrase,
        database_paths: data.backups.flatMap((backup) => backup.database_names),
    };
}

/**
 * The value sent for the server: the agent only when "use an agent" is on,
 * and none of the fields that exist only for the UI.
 */
export function submittedData(data: ServerFormData): Omit<ServerFormData, 'use_agent'> {
    const { use_agent: useAgent, ...rest } = data;

    return { ...rest, agent_id: useAgent ? rest.agent_id : null };
}
