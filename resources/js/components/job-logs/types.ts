import type { DatabaseTypeValue } from '@/components/database-type-icon';
import type { JobStatus } from '@/components/job-status-indicator';
import type { VolumeTypeValue } from '@/components/volume-type-icon';

export interface JobLogLine {
    time: string;
    date: string;
    level: string;
    state: string;
    running: boolean;
    command: string | null;
    message: string | null;
    output: { text: string; truncated: boolean }[];
    exitCode: number | null;
    duration: string | null;
    context: string | null;
}

/** BackupJobController@show (JobLogsResource). */
export interface JobLogs {
    id: string;
    status: JobStatus;
    kind: 'backup' | 'restore';
    snapshotId: string | null;
    databaseType: DatabaseTypeValue | null;
    title: string | null;
    restoreTarget: string | null;
    otherOrganization: string | null;
    heartbeat: { ageSeconds: number; warningSeconds: number; retryMinutes: number | null } | null;
    missingFile: { lastVerifiedAt: string | null; lastVerifiedAgo: string | null } | null;
    compression: { value: 'gzip' | 'zstd' | 'encrypted'; label: string } | null;
    volumes: { type: VolumeTypeValue; label: string }[];
    agentName: string | null;
    metadata: string | null;
    startedAt: string | null;
    duration: string | null;
    triggeredBy: string | null;
    logs: JobLogLine[];
    can: { cancel: boolean };
}
