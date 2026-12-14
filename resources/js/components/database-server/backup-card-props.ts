import type { BackupEntry, DatabaseTypeOption, FormErrors } from './types';

/** What each part of a backup configuration card receives. */
export interface BackupPartProps {
    /** Unique among the cards, for the names of their radio groups. */
    cardKey: string;
    entry: BackupEntry;
    type: DatabaseTypeOption;
    onChange: (patch: Partial<BackupEntry>) => void;
    /** The error of one field of this card (`database_names`, `volume_ids`...). */
    error: (field: string) => string | undefined;
}

export type { FormErrors };
