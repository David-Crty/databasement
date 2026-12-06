import { DocumentIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';

import type { BackupPartProps } from './backup-card-props';
import { SubgroupHeading } from './form-section';

/**
 * The database files (SQLite) or paths and aliases (Firebird) a card backs
 * up, one per row.
 */
export function BackupPaths({ entry, type, onChange, error, sshEnabled }: BackupPartProps & { sshEnabled: boolean }) {
    const rows = entry.database_names.length > 0 ? entry.database_names : [''];
    const firebird = type.value === 'firebird';

    const placeholder = firebird ? __('e.g., /var/lib/firebird/data/main.fdb or main.fdb') : __('e.g., /var/data/database.sqlite');
    const hint = firebird
        ? __("Absolute path on the Firebird server, or an alias defined in the server's databases.conf")
        : sshEnabled
          ? __('Absolute paths on the remote SSH server')
          : __('Absolute paths to SQLite database files');

    const setRow = (index: number, value: string) => onChange({ database_names: rows.map((path, row) => (row === index ? value : path)) });

    return (
        <div className="space-y-3">
            <SubgroupHeading icon={DocumentIcon}>{firebird ? __('Database paths or aliases') : __('Database file paths')}</SubgroupHeading>

            <div className="space-y-2">
                {rows.map((path, index) => (
                    <div key={index} className="flex items-center gap-2">
                        <Input
                            className="flex-1"
                            placeholder={placeholder}
                            value={path}
                            error={error(`database_names.${index}`) ?? (index === 0 ? error('database_names') : undefined)}
                            onChange={(event) => setRow(index, event.target.value)}
                        />
                        {rows.length > 1 && (
                            <Button
                                className="btn-square btn-ghost text-error btn-sm"
                                icon={TrashIcon}
                                aria-label={__('Remove')}
                                onClick={() => onChange({ database_names: rows.filter((_, row) => row !== index) })}
                            />
                        )}
                    </div>
                ))}
                <Button
                    className="btn-ghost btn-sm"
                    icon={PlusIcon}
                    label={__('Add path')}
                    onClick={() => onChange({ database_names: [...rows, ''] })}
                />
                <p className="text-xs opacity-50">{hint}</p>
            </div>
        </div>
    );
}
