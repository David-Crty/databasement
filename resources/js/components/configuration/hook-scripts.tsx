import { ArrowDownTrayIcon, ArrowUpTrayIcon, BookOpenIcon, CommandLineIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { __ } from '@/lib/i18n';

import { HookScriptEditor } from './hook-script-editor';

const BACKUP_PLACEHOLDER = `# Post-backup
curl -fsS -X POST https://example.com/hooks/backup \\
  -d "database=$BACKUP_DATABASE_NAME" \\
  -d "file=$BACKUP_FILENAME" \\
  -d "size=$BACKUP_FILE_SIZE"`;

interface HookScriptsProps {
    postBackup: string;
    postRestore: string;
    errors: { post_backup_script?: string; post_restore_script?: string };
    disabled: boolean;
    onChange: (field: 'post_backup_script' | 'post_restore_script', value: string) => void;
}

/**
 * The post-backup and post-restore scripts. They run as shell on the worker
 * host, so only super admins see them.
 */
export function HookScripts({ postBackup, postRestore, errors, disabled, onChange }: HookScriptsProps) {
    return (
        <div className="mt-2 space-y-4 border-t border-base-200/60 pt-6">
            <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-base-200 text-base-content/70">
                    <CommandLineIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-semibold text-base-content">{__('Hook Scripts')}</h3>
            </div>

            <Alert
                icon={InformationCircleIcon}
                className="alert-info"
                actions={
                    <Button
                        label={__('Learn more')}
                        icon={BookOpenIcon}
                        href="https://david-crty.github.io/databasement/self-hosting/configuration/backup#hook-scripts"
                        newTab
                        className="btn-sm"
                    />
                }
            >
                {__(
                    'Run a shell script after every successful backup or restore. Scripts run with `:shebang` on the worker host, and their output appears in the job log. Find example in doc',
                    { shebang: '#!/bin/sh' },
                )}
            </Alert>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <HookScriptEditor
                    title={__('Post-backup Script')}
                    icon={ArrowDownTrayIcon}
                    barClassName="bg-success/5"
                    chipClassName="bg-success/10 text-success"
                    placeholder={BACKUP_PLACEHOLDER}
                    variables={{
                        BACKUP_SERVER_ID: __('Database server ID'),
                        BACKUP_SERVER_NAME: __('Database server name'),
                        BACKUP_DATABASE_NAME: __('Backed-up database name'),
                        BACKUP_DATABASE_TYPE: __('Database type (mysql, postgresql, …)'),
                        BACKUP_FILENAME: __('Path of the file written to the volume'),
                        BACKUP_FILE_SIZE: __('Backup file size in bytes'),
                        BACKUP_CHECKSUM: __('SHA-256 checksum of the backup'),
                        BACKUP_VOLUME_NAME: __('Destination volume name'),
                    }}
                    value={postBackup}
                    error={errors.post_backup_script}
                    disabled={disabled}
                    onChange={(value) => onChange('post_backup_script', value)}
                />
                <HookScriptEditor
                    title={__('Post-restore Script')}
                    icon={ArrowUpTrayIcon}
                    barClassName="bg-info/5"
                    chipClassName="bg-info/10 text-info"
                    placeholder=""
                    variables={{
                        RESTORE_SERVER_ID: __('Target database server ID'),
                        RESTORE_SERVER_NAME: __('Target database server name'),
                        RESTORE_DATABASE_NAME: __('Target database name'),
                        RESTORE_DATABASE_TYPE: __('Database type (mysql, postgresql, …)'),
                        RESTORE_SOURCE_DATABASE: __('Original database name in the snapshot'),
                        RESTORE_SNAPSHOT_FILENAME: __('Snapshot file restored from the volume'),
                        RESTORE_VOLUME_NAME: __('Source volume name'),
                    }}
                    value={postRestore}
                    error={errors.post_restore_script}
                    disabled={disabled}
                    onChange={(value) => onChange('post_restore_script', value)}
                />
            </div>
        </div>
    );
}
