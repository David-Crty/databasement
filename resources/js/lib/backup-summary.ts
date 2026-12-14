import { __, trans_choice } from '@/lib/i18n';

/**
 * The live summary of a backup configuration card. The rules it reflects
 * (required fields, valid pattern) are enforced by the server on save; this
 * only describes the plan while it is being typed.
 */

interface SummaryEntry {
    volume_ids: string[];
    backup_schedule_id: string;
    retention_policy: string;
    retention_days: number | null;
    gfs_keep_daily: number | null;
    gfs_keep_weekly: number | null;
    gfs_keep_monthly: number | null;
    database_selection_mode: string;
    database_names: string[];
    database_names_input: string;
    database_include_pattern: string;
}

interface SummaryType {
    identifiesDatabasesByPath: boolean;
    discoversDatabases: boolean;
}

/**
 * The comma-separated names typed when no database list could be loaded.
 */
export function parseNameList(input: string): string[] {
    return input
        .split(',')
        .map((name) => name.trim())
        .filter((name) => name !== '');
}

/**
 * The path with its `{year}`, `{month}`, `{day}` placeholders resolved for
 * today, or null when there is no path.
 */
export function resolvePath(path: string, placeholders: Record<string, string>): string | null {
    const trimmed = path.trim();

    if (trimmed === '') {
        return null;
    }

    return Object.entries(placeholders).reduce((resolved, [placeholder, value]) => resolved.split(placeholder).join(value), trimmed);
}

/** A `/` not escaped by a backslash, which ends the server's `/…/i` delimiters. */
const UNESCAPED_DELIMITER = /(^|[^\\])(\\\\)*\//;

export function isValidPattern(pattern: string): boolean {
    if (pattern === '' || UNESCAPED_DELIMITER.test(pattern)) {
        return false;
    }

    try {
        new RegExp(pattern, 'i');

        return true;
    } catch {
        return false;
    }
}

/**
 * The databases a pattern keeps, matched case-insensitively.
 */
export function filterByPattern(databases: string[], pattern: string): string[] {
    if (!isValidPattern(pattern)) {
        return [];
    }

    const regex = new RegExp(pattern, 'i');

    return databases.filter((name) => regex.test(name));
}

export function selectionSummary(entry: SummaryEntry, type: SummaryType): string | null {
    if (type.identifiesDatabasesByPath) {
        const count = entry.database_names.filter((path) => path.trim() !== '').length;

        return count === 0 ? null : trans_choice('{1} :count file|[2,*] :count files', count);
    }

    if (!type.discoversDatabases) {
        return null;
    }

    if (entry.database_selection_mode === 'all') {
        return __('All databases');
    }

    if (entry.database_selection_mode === 'selected') {
        const count = entry.database_names.length || parseNameList(entry.database_names_input).length;

        return count === 0 ? null : trans_choice('{1} :count database|[2,*] :count databases', count);
    }

    return entry.database_include_pattern === '' ? null : __('databases matching /:pattern/i', { pattern: entry.database_include_pattern });
}

export function retentionSummary(entry: SummaryEntry): string {
    if (entry.retention_policy === 'forever') {
        return __('indefinitely');
    }

    if (entry.retention_policy === 'days') {
        return trans_choice('{1} the last :count day|[2,*] the last :count days', entry.retention_days ?? 14);
    }

    const parts: string[] = [];

    if (entry.gfs_keep_daily) {
        parts.push(trans_choice('{1} :count daily|[2,*] :count daily', entry.gfs_keep_daily));
    }

    if (entry.gfs_keep_weekly) {
        parts.push(trans_choice('{1} :count weekly|[2,*] :count weekly', entry.gfs_keep_weekly));
    }

    if (entry.gfs_keep_monthly) {
        parts.push(trans_choice('{1} :count monthly|[2,*] :count monthly', entry.gfs_keep_monthly));
    }

    return parts.length === 0 ? __('GFS (not configured)') : __('GFS (:tiers)', { tiers: parts.join(', ') });
}

/**
 * Whether the card holds enough to describe the whole plan.
 */
export function isComplete(entry: SummaryEntry, type: SummaryType): boolean {
    if (entry.volume_ids.length === 0 || entry.backup_schedule_id === '') {
        return false;
    }

    if (entry.retention_policy === 'days' && !entry.retention_days) {
        return false;
    }

    if (entry.retention_policy === 'gfs' && !entry.gfs_keep_daily && !entry.gfs_keep_weekly && !entry.gfs_keep_monthly) {
        return false;
    }

    if (!type.identifiesDatabasesByPath && !type.discoversDatabases) {
        return true;
    }

    return selectionSummary(entry, type) !== null;
}
