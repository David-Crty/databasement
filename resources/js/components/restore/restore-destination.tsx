import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';

import { index as ownershipStatements } from '@/actions/App/Http/Controllers/Web/Restore/RestoreOwnershipStatementController';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

const PREVIEW_DEBOUNCE_MS = 300;

/** The destination of a restore, in the field names the restore endpoints take. */
export interface DestinationValues {
    target_server_id: string;
    schema_name: string;
    force_database: boolean;
    owner_user: string;
    parallel_restore: boolean;
}

export const emptyDestination = (): DestinationValues => ({
    target_server_id: '',
    schema_name: '',
    force_database: false,
    owner_user: '',
    parallel_restore: false,
});

interface RestoreDestinationProps {
    values: DestinationValues;
    onChange: (values: Partial<DestinationValues>) => void;
    /** The server choice; absent when the target is fixed. */
    targets?: { options: SelectOption[]; onSelect: (id: string) => void };
    /** The type of the chosen target, null until one is chosen. */
    targetType: DatabaseTypeValue | null;
    /** Databases already on the target, offered as you type. */
    databases: string[];
    /** The snapshot was dumped with its owners and privileges. */
    preservesPrivileges?: boolean;
    /** Whether the snapshot is a custom-format archive; unknown (null) for a scheduled restore. */
    customFormat?: boolean | null;
    errors: Partial<Record<string, string>>;
}

/**
 * The "destination" step shared by the restore wizard and the scheduled
 * restore form: target server, database name and the per-restore options.
 */
export function RestoreDestination({
    values,
    onChange,
    targets,
    targetType,
    databases,
    preservesPrivileges = false,
    customFormat = null,
    errors,
}: RestoreDestinationProps) {
    const isSqlite = targetType === 'sqlite';
    const isPostgres = targetType === 'postgres';

    return (
        <>
            {targets && (
                <Select
                    label={__('Target Server')}
                    placeholder={__('Select a target server')}
                    options={targets.options}
                    value={values.target_server_id}
                    error={errors.target_server_id}
                    onChange={(event) => targets.onSelect(event.target.value)}
                />
            )}

            {targetType && (
                <>
                    <DatabaseNameInput
                        label={isSqlite ? __('Destination database path') : __('Destination database name')}
                        placeholder={isSqlite ? '/data/staging.sqlite' : __('Type or select database name...')}
                        value={values.schema_name}
                        databases={databases}
                        error={errors.schema_name}
                        onChange={(schema_name) => onChange({ schema_name })}
                    />

                    {values.schema_name !== '' && databases.includes(values.schema_name) && (
                        <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                            {__('The database')} <span className="badge badge-dash badge-error">{values.schema_name}</span> {__('already exists.')}
                            <br />
                            {__('It will be overwritten if you continue.')}
                        </Alert>
                    )}

                    {isPostgres && (
                        <OwnerField
                            value={values.owner_user}
                            database={values.schema_name}
                            preservesPrivileges={preservesPrivileges}
                            error={errors['options.owner_user']}
                            onChange={(owner_user) => onChange({ owner_user })}
                        />
                    )}

                    {(targetType === 'mysql' || isPostgres) && (
                        <Checkbox
                            label={__('Drop and recreate database before restore')}
                            hint={__(
                                'Not usually needed — dumps already include per-table DROP/CREATE statements. Use this only if you need a completely clean database (e.g. to remove tables not in the snapshot).',
                            )}
                            checked={values.force_database}
                            onChange={(force_database) => onChange({ force_database })}
                        />
                    )}

                    {isPostgres && customFormat !== false && (
                        <Checkbox
                            label={__('Parallel restore (4 jobs)')}
                            hint={__(
                                'Faster for large custom-format snapshots. Leave off if the database uses extensions whose tables reference each other (e.g. pgAgent): their data can load out of order and fail foreign keys.',
                            )}
                            checked={values.parallel_restore}
                            onChange={(parallel_restore) => onChange({ parallel_restore })}
                        />
                    )}
                </>
            )}
        </>
    );
}

/**
 * The database name, with the target's existing databases offered as you type.
 */
function DatabaseNameInput({
    label,
    placeholder,
    value,
    databases,
    error,
    onChange,
}: {
    label: string;
    placeholder: string;
    value: string;
    databases: string[];
    error?: string;
    onChange: (value: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const matching = value === '' ? databases : databases.filter((database) => database.toLowerCase().includes(value.toLowerCase()));

    return (
        <div
            className="relative"
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setOpen(false);
                }
            }}
        >
            <Input
                label={label}
                placeholder={placeholder}
                value={value}
                error={error}
                autoComplete="off"
                onFocus={() => setOpen(true)}
                onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
                onChange={(event) => {
                    onChange(event.target.value);
                    setOpen(true);
                }}
            />
            {open && matching.length > 0 && (
                <div
                    role="listbox"
                    aria-label={label}
                    className="absolute z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-base-300 bg-base-100 shadow-lg"
                >
                    {matching.map((database) => (
                        <button
                            key={database}
                            type="button"
                            role="option"
                            aria-selected={value === database}
                            className={cn(
                                'block w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-base-200',
                                value === database && 'bg-primary/10 font-medium',
                            )}
                            onClick={() => {
                                onChange(database);
                                setOpen(false);
                            }}
                        >
                            {database}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/**
 * The PostgreSQL owner, with the SQL that naming one runs (built by the server).
 */
function OwnerField({
    value,
    database,
    preservesPrivileges,
    error,
    onChange,
}: {
    value: string;
    database: string;
    preservesPrivileges: boolean;
    error?: string;
    onChange: (value: string) => void;
}) {
    const { run } = useJsonAction<{ database: string; owner: string; preserves_privileges: number }, { statements: string[] }>(ownershipStatements());
    const owner = value.trim();
    const asked = `${database}\n${owner}\n${preservesPrivileges}`;
    // The preview of what is asked now; an answer to an older question is not shown.
    const [preview, setPreview] = useState<{ asked: string; statements: string[] }>({ asked: '', statements: [] });
    const statements = preview.asked === asked ? preview.statements : [];

    useEffect(() => {
        if (owner === '' || database === '') {
            return;
        }

        const timer = window.setTimeout(() => {
            run(
                { database, owner, preserves_privileges: preservesPrivileges ? 1 : 0 },
                { onSuccess: (result) => setPreview({ asked, statements: result.statements }) },
            ).catch(() => undefined);
        }, PREVIEW_DEBOUNCE_MS);

        return () => window.clearTimeout(timer);
        // `run` is rebuilt each render; the question is what matters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [asked]);

    return (
        <div>
            <Input
                label={preservesPrivileges ? __('Set database owner before restore') : __('Transfer database ownership to user before restore')}
                placeholder={__('PostgreSQL username (leave empty to skip)')}
                value={value}
                error={error}
                onChange={(event) => onChange(event.target.value)}
            />

            {owner !== '' && statements.length > 0 && (
                <div className="mt-1 fieldset-label block text-xs">
                    {__('This SQL will be run before the restore:')}
                    <pre className="mt-1 overflow-x-auto rounded-box bg-base-200 p-3">
                        <code className="select-all">{statements.join('\n')}</code>
                    </pre>
                </div>
            )}

            <div className="mt-1 fieldset-label text-xs">
                {__('Restoring over existing objects requires ownership of them, not just privileges.')}{' '}
                <a
                    href="https://david-crty.github.io/databasement/user-guide/database-servers#postgresql"
                    target="_blank"
                    rel="noopener"
                    className="link link-primary underline-offset-2"
                >
                    {__('PostgreSQL permissions')}
                </a>
            </div>
        </div>
    );
}
