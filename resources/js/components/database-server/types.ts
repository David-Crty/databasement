import type { AgentStatus } from '@/components/agent-status-indicator';
import type { BackupConfiguration } from '@/components/database-server/backup-configuration';
import type { NotificationTriggerValue } from '@/components/database-server/notification-indicator';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import type { NotificationChannelTypeValue } from '@/components/notification-channel-type-icon';

/**
 * A database type as the server form offers it (`DatabaseTypeResource`): the
 * per-type knowledge the form needs, computed in PHP.
 */
export interface DatabaseTypeOption {
    value: DatabaseTypeValue;
    label: string;
    defaultPort: number;
    /** Values filled in, when blank, as the user switches to the type. */
    defaults: { field: string; value: string }[];
    optionalCredentials: boolean;
    identifiesDatabasesByPath: boolean;
    discoversDatabases: boolean;
    supportsExcludedTables: boolean;
    supportsDumpFlags: boolean;
}

export type RetentionPolicy = 'days' | 'gfs' | 'forever';
export type SelectionMode = 'all' | 'selected' | 'pattern';
export type NotificationTrigger = 'all' | 'success' | 'failure' | 'none';
export type ChannelSelection = 'all' | 'selected';
export type SshAuthType = 'password' | 'key';
export type SshConfigMode = 'existing' | 'create';

/** One backup configuration card (`BackupConfigurationFormResource`). */
export interface BackupEntry {
    id: string | null;
    volume_ids: string[];
    path: string;
    backup_schedule_id: string;
    retention_policy: RetentionPolicy;
    retention_days: number | null;
    gfs_keep_daily: number | null;
    gfs_keep_weekly: number | null;
    gfs_keep_monthly: number | null;
    database_selection_mode: SelectionMode;
    database_names: string[];
    database_names_input: string;
    database_include_pattern: string;
    exclude_tables: boolean;
    excluded_tables: string;
}

/** A saved server as the edit form starts from (`DatabaseServerFormResource`), secrets left out. */
export interface ServerFormValues {
    name: string;
    description: string;
    database_type: DatabaseTypeValue;
    host: string;
    port: string;
    username: string;
    auth_source: string;
    srv_enabled: boolean;
    connection_options: string;
    ssl_enabled: boolean;
    connection_database: string;
    dump_flags: string;
    dump_format: string;
    dump_privileges: boolean;
    agent_id: string | null;
    backups_enabled: boolean;
    notification_trigger: NotificationTrigger;
    notification_channel_selection: ChannelSelection;
    notification_channel_ids: string[];
    ssh_enabled: boolean;
    ssh_config_mode: SshConfigMode;
    ssh_config_id: string | null;
    ssh_host: string;
    ssh_port: string;
    ssh_username: string;
    ssh_auth_type: SshAuthType;
    ssh_compression: boolean;
    backups: BackupEntry[];
}

export interface EditedServer {
    id: string;
    values: ServerFormValues;
}

/** Everything the form holds: the server fields, the secrets, and what only drives the UI. */
export interface ServerFormData extends Omit<ServerFormValues, 'database_type'> {
    database_type: DatabaseTypeValue | '';
    password: string;
    ssh_password: string;
    ssh_private_key: string;
    ssh_key_passphrase: string;
    use_agent: boolean;
    return_url: string;
}

export interface AgentOption {
    value: string;
    label: string;
    status: AgentStatus;
    lastHeartbeat: string | null;
}

export interface VolumeOption {
    value: string;
    label: string;
    name: string;
    local: boolean;
}

export interface ScheduleOption {
    value: string;
    label: string;
    /** "<cron in words> (<name>)", for the card summary. */
    summary: string;
}

export interface SshConfigOption {
    value: string;
    label: string;
    host: string;
    port: string;
    username: string;
    authType: SshAuthType;
    compression: boolean;
}

export interface NotificationChannelOption {
    value: string;
    label: string;
    type: NotificationChannelTypeValue;
    typeLabel: string;
}

/** The props the create and edit pages share. */
export interface ServerFormOptions {
    types: DatabaseTypeOption[];
    agents: AgentOption[];
    volumes: VolumeOption[];
    schedules: ScheduleOption[];
    sshConfigs: SshConfigOption[];
    notificationChannels: NotificationChannelOption[];
    datePlaceholders: Record<string, string>;
    newBackup: BackupEntry;
}

export type FormErrors = Partial<Record<string, string>>;

/** What every section of the form receives: the shared form state. */
export interface SectionProps {
    data: ServerFormData;
    errors: FormErrors;
    update: (patch: Partial<ServerFormData>) => void;
}

/** A server as its page shows it (`DatabaseServerResource`). */
export interface ServerDetails {
    id: string;
    name: string;
    description: string | null;
    type: DatabaseTypeValue;
    typeLabel: string;
    host: string;
    port: number;
    username: string | null;
    hasPassword: boolean;
    databaseFiles: string[];
    ssl: boolean | null;
    authSource: string | null;
    dumpFormat: string | null;
    dumpFlags: string | null;
    ssh: string | null;
    agent: { name: string; online: boolean; status: AgentStatus; lastHeartbeatAgo: string | null } | null;
    backupsEnabled: boolean;
    backups: BackupConfiguration[];
}

/** What a server notifies on, and through which channels. */
export interface ServerNotificationSummary {
    trigger: NotificationTriggerValue;
    label: string;
    selection: 'all' | 'selected';
    channels: { name: string; type: NotificationChannelTypeValue; typeLabel: string }[];
}
