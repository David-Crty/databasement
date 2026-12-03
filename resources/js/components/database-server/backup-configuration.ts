import type { VolumeTypeValue } from '@/components/volume-type-icon';

/** `BackupConfigurationResource`: a backup configuration summed up. */
export interface BackupConfiguration {
    id: string;
    label: string;
    chip: { schedule: string; volume: string; databases: string | null; retention: string | null };
    volumeType: VolumeTypeValue | null;
    what: string | null;
    names: string[];
    namesArePaths: boolean;
    pattern: string | null;
    excludedTables: string[];
    where: string | null;
    path: string | null;
    when: string;
    keep: string;
}
