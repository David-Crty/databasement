import type { DisplayStatus, JobStatus } from '@/components/job-status-indicator';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import type { SnapshotDownload } from '@/components/snapshot/snapshot-download-modal';
import type { SnapshotVolume } from '@/components/snapshot-volume-badge';

/** A row of the snapshots list (`SnapshotResource`). */
export interface SnapshotRow {
    id: string;
    databaseName: string;
    databaseType: DatabaseTypeValue;
    server: { id: string; name: string };
    status: DisplayStatus;
    job: { id: string; status: JobStatus; runningFor: string | null; duration: string | null; can: { cancel: boolean } };
    size: string | null;
    createdAt: string | null;
    createdAgo: string | null;
    comment: string | null;
    locked: boolean;
    deleting: boolean;
    missingFile: { lastVerifiedAt: string | null; lastVerifiedAgo: string | null } | null;
    volumes: SnapshotVolume[];
    downloads: SnapshotDownload[];
    can: { restore: boolean; download: boolean; delete: boolean; deleteIfUnlocked: boolean; lock: boolean; comment: boolean };
}
