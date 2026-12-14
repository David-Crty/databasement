import { filterByPattern, isComplete, isValidPattern, parseNameList, resolvePath, retentionSummary, selectionSummary } from '@/lib/backup-summary';

const discovering = { identifiesDatabasesByPath: false, discoversDatabases: true };
const byPath = { identifiesDatabasesByPath: true, discoversDatabases: false };
const whole = { identifiesDatabasesByPath: false, discoversDatabases: false };

const entry = {
    volume_ids: ['v1'],
    backup_schedule_id: 's1',
    retention_policy: 'days',
    retention_days: 14,
    gfs_keep_daily: 7,
    gfs_keep_weekly: 4,
    gfs_keep_monthly: 12,
    database_selection_mode: 'all',
    database_names: [] as string[],
    database_names_input: '',
    database_include_pattern: '',
};

describe('backup summary', () => {
    it('parses the typed list of names', () => {
        expect(parseNameList(' db1, ,db2 ,')).toEqual(['db1', 'db2']);
    });

    it('resolves the date placeholders of a path', () => {
        expect(resolvePath(' backups/{year}/{month}/{day} ', { '{year}': '2026', '{month}': '12', '{day}': '02' })).toBe('backups/2026/12/02');
        expect(resolvePath('  ', {})).toBeNull();
    });

    it('filters databases by a case-insensitive pattern', () => {
        expect(filterByPattern(['prod_users', 'PROD_orders', 'staging'], '^prod_')).toEqual(['prod_users', 'PROD_orders']);
        expect(filterByPattern(['prod'], '(unclosed')).toEqual([]);
        expect(isValidPattern('')).toBe(false);
        expect(isValidPattern('^prod/x')).toBe(false);
        expect(isValidPattern('^a\\\\/b')).toBe(false);
        expect(isValidPattern('^prod\\/x')).toBe(true);
    });

    it('describes what a card backs up', () => {
        expect(selectionSummary(entry, discovering)).toBe('All databases');
        expect(selectionSummary({ ...entry, database_selection_mode: 'selected', database_names: ['a', 'b'] }, discovering)).toBe('2 databases');
        expect(selectionSummary({ ...entry, database_selection_mode: 'selected', database_names_input: 'a' }, discovering)).toBe('1 database');
        expect(selectionSummary({ ...entry, database_selection_mode: 'selected' }, discovering)).toBeNull();
        expect(selectionSummary({ ...entry, database_selection_mode: 'pattern', database_include_pattern: '^prod' }, discovering)).toBe(
            'databases matching /^prod/i',
        );
        expect(selectionSummary({ ...entry, database_names: ['/a.sqlite', ''] }, byPath)).toBe('1 file');
        expect(selectionSummary(entry, whole)).toBeNull();
    });

    it('describes how long a card keeps its snapshots', () => {
        expect(retentionSummary({ ...entry, retention_days: 1 })).toBe('the last 1 day');
        expect(retentionSummary({ ...entry, retention_days: 90 })).toBe('the last 90 days');
        expect(retentionSummary({ ...entry, retention_policy: 'gfs' })).toBe('GFS (7 daily, 4 weekly, 12 monthly)');
        expect(retentionSummary({ ...entry, retention_policy: 'gfs', gfs_keep_daily: 1, gfs_keep_weekly: 0, gfs_keep_monthly: null })).toBe(
            'GFS (1 daily)',
        );
        expect(retentionSummary({ ...entry, retention_policy: 'gfs', gfs_keep_daily: null, gfs_keep_weekly: null, gfs_keep_monthly: null })).toBe(
            'GFS (not configured)',
        );
        expect(retentionSummary({ ...entry, retention_policy: 'forever' })).toBe('indefinitely');
    });

    it('is complete once volume, schedule, retention and selection are set', () => {
        expect(isComplete(entry, discovering)).toBe(true);
        expect(isComplete({ ...entry, volume_ids: [] }, discovering)).toBe(false);
        expect(isComplete({ ...entry, backup_schedule_id: '' }, discovering)).toBe(false);
        expect(isComplete({ ...entry, retention_days: null }, discovering)).toBe(false);
        expect(isComplete({ ...entry, retention_policy: 'gfs', gfs_keep_daily: 0, gfs_keep_weekly: 0, gfs_keep_monthly: 0 }, discovering)).toBe(
            false,
        );
        expect(isComplete({ ...entry, database_selection_mode: 'selected' }, discovering)).toBe(false);
        expect(isComplete(entry, whole)).toBe(true);
        expect(isComplete(entry, byPath)).toBe(false);
    });
});
