import { PlayIcon } from '@heroicons/react/24/outline';
import { router, useForm } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

import { update } from '@/actions/App/Http/Controllers/Web/Configuration/BackupConfigurationController';
import { store as runCleanup } from '@/actions/App/Http/Controllers/Web/Configuration/SnapshotCleanupController';
import { store as runVerification } from '@/actions/App/Http/Controllers/Web/Configuration/SnapshotFileVerificationController';
import { CardHeading } from '@/components/card-heading';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { useCronDescription } from '@/hooks/use-cron-description';
import { __ } from '@/lib/i18n';
import { surfaceValidationErrors } from '@/lib/validation-feedback';

import { ConfigRow } from './config-row';
import { HookScripts } from './hook-scripts';
import { Badge } from '@/components/ui/badge';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface BackupSettings {
    working_directory: string;
    compression: string;
    compression_level: number;
    compression_multithread: boolean;
    job_timeout: number;
    job_tries: number;
    job_backoff: number;
    cleanup_cron: string;
    verify_files: boolean;
    verify_files_cron: string;
    /** Null for those who may not see the hook scripts. */
    post_backup_script: string | null;
    post_restore_script: string | null;
}

export interface CompressionOption {
    value: string;
    label: string;
    maxLevel: number;
    multithreading: boolean;
}

interface BackupSettingsFormProps {
    settings: BackupSettings;
    cronDescriptions: { cleanup_cron: string; verify_files_cron: string };
    compressionOptions: CompressionOption[];
    can: { manage: boolean; managePostScripts: boolean };
}

type NumberField = 'job_timeout' | 'job_tries' | 'job_backoff';

export function BackupSettingsForm({ settings, cronDescriptions, compressionOptions, can }: BackupSettingsFormProps) {
    const form = useForm(settings);
    useClearErrorsOnChange(form);
    const [running, setRunning] = useState<'cleanup' | 'verification' | null>(null);
    const cleanupDescription = useCronDescription(form.data.cleanup_cron, cronDescriptions.cleanup_cron);
    const verifyDescription = useCronDescription(form.data.verify_files_cron, cronDescriptions.verify_files_cron);
    const compression = compressionOptions.find((option) => option.value === form.data.compression);
    const maxLevel = compression?.maxLevel ?? 19;
    const readOnly = !can.manage;

    const chooseCompression = (value: string) => {
        const max = compressionOptions.find((option) => option.value === value)?.maxLevel;

        form.setData((data) => ({
            ...data,
            compression: value,
            compression_level: max !== undefined ? Math.min(data.compression_level, max) : data.compression_level,
        }));
    };

    const run = (job: 'cleanup' | 'verification') =>
        router.visit(job === 'cleanup' ? runCleanup() : runVerification(), {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setRunning(job),
            onFinish: () => setRunning(null),
        });

    const numberInput = (field: NumberField, min: number, max: number) => (
        <Input
            id={field}
            type="number"
            min={min}
            max={max}
            value={Number.isNaN(form.data[field]) ? '' : form.data[field]}
            error={form.errors[field]}
            disabled={readOnly}
            onChange={(event) => form.setData(field, event.target.valueAsNumber)}
        />
    );

    const cronInput = (field: 'cleanup_cron' | 'verify_files_cron', description: string | null | undefined, runNow: ReactNode) => (
        <div className="flex items-start gap-2">
            <div className="flex-1">
                <Input
                    id={field}
                    value={form.data[field]}
                    error={form.errors[field]}
                    disabled={readOnly}
                    onChange={(event) => form.setData(field, event.target.value)}
                />
                <div className="mt-1 fieldset-label text-xs">{description}</div>
            </div>
            {can.manage && runNow}
        </div>
    );

    return (
        <Card shadow className="min-w-0">
            <CardHeading title={__('Backup')} subtitle={__('Backup and restore operation settings.')} docs="self-hosting/configuration/backup" />

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.submit(update(), { preserveScroll: true, preserveState: true, onError: surfaceValidationErrors });
                }}
            >
                <div className="divide-y divide-base-200/80">
                    <ConfigRow
                        label={__('Working Directory')}
                        htmlFor="working_directory"
                        description={__('Temporary directory for backup and restore operations.')}
                    >
                        <Input
                            id="working_directory"
                            value={form.data.working_directory}
                            error={form.errors.working_directory}
                            disabled={readOnly}
                            onChange={(event) => form.setData('working_directory', event.target.value)}
                        />
                    </ConfigRow>

                    <ConfigRow
                        label={__('Compression')}
                        htmlFor="compression"
                        description={
                            <>
                                {__('Compression algorithm used for backup files.')}{' '}
                                {form.data.compression === 'encrypted' && (
                                    <a
                                        href="https://david-crty.github.io/databasement/self-hosting/configuration/backup"
                                        target="_blank"
                                        rel="noopener"
                                        className="link link-primary underline-offset-2"
                                    >
                                        {__('To customise the encryption key, check the documentation.')}
                                    </a>
                                )}
                            </>
                        }
                    >
                        <Select
                            id="compression"
                            options={compressionOptions}
                            value={form.data.compression}
                            error={form.errors.compression}
                            disabled={readOnly}
                            onChange={(event) => chooseCompression(event.target.value)}
                        />
                    </ConfigRow>

                    <ConfigRow
                        label={__('Compression Level')}
                        htmlFor="compression_level"
                        description={__('Higher levels compress smaller but run slower.')}
                    >
                        <div>
                            <div className="flex items-center gap-4">
                                <input
                                    id="compression_level"
                                    type="range"
                                    min={1}
                                    max={maxLevel}
                                    value={form.data.compression_level}
                                    disabled={readOnly}
                                    onChange={(event) => form.setData('compression_level', event.target.valueAsNumber)}
                                    className="range flex-1 range-primary range-xs"
                                />
                                <Badge className="shrink-0 font-mono whitespace-nowrap tabular-nums badge-neutral">
                                    {form.data.compression_level} / {maxLevel}
                                </Badge>
                            </div>
                            {form.errors.compression_level && <div className="text-sm text-error">{form.errors.compression_level}</div>}
                        </div>
                    </ConfigRow>

                    {compression?.multithreading && (
                        <ConfigRow
                            label={__('Multithreaded Compression')}
                            htmlFor="compression_multithread"
                            description={__('Use all available CPU cores to speed up compression.')}
                        >
                            <Toggle
                                id="compression_multithread"
                                checked={form.data.compression_multithread}
                                disabled={readOnly}
                                onChange={(checked) => form.setData('compression_multithread', checked)}
                            />
                        </ConfigRow>
                    )}

                    <ConfigRow
                        label={__('Job Timeout')}
                        htmlFor="job_timeout"
                        description={__('Maximum number of seconds a backup or restore job can run before timing out.')}
                    >
                        {numberInput('job_timeout', 60, 86400)}
                    </ConfigRow>

                    <ConfigRow label={__('Job Tries')} htmlFor="job_tries" description={__('Number of attempts before a job is marked as failed.')}>
                        {numberInput('job_tries', 1, 10)}
                    </ConfigRow>

                    <ConfigRow
                        label={__('Job Backoff')}
                        htmlFor="job_backoff"
                        description={__('Number of seconds to wait before retrying a failed job.')}
                    >
                        {numberInput('job_backoff', 0, 3600)}
                    </ConfigRow>

                    <ConfigRow
                        label={__('Cleanup Cron')}
                        htmlFor="cleanup_cron"
                        description={__('Cron expression that controls when old snapshots are cleaned up.')}
                    >
                        {cronInput(
                            'cleanup_cron',
                            cleanupDescription,
                            <Button
                                icon={PlayIcon}
                                tooltip={__('Run now')}
                                aria-label={__('Run now')}
                                className="mt-1 btn-ghost btn-sm"
                                loading={running === 'cleanup'}
                                onClick={() => run('cleanup')}
                            />,
                        )}
                    </ConfigRow>

                    <ConfigRow
                        label={__('Verify Snapshot Files')}
                        htmlFor="verify_files"
                        description={__('Periodically check that backup files still exist on their storage volumes.')}
                    >
                        <Toggle
                            id="verify_files"
                            checked={form.data.verify_files}
                            disabled={readOnly}
                            onChange={(checked) => form.setData('verify_files', checked)}
                        />
                    </ConfigRow>

                    {form.data.verify_files && (
                        <ConfigRow
                            label={__('Verify Files Cron')}
                            htmlFor="verify_files_cron"
                            description={__('Cron expression that controls when snapshot file verification runs.')}
                        >
                            {cronInput(
                                'verify_files_cron',
                                verifyDescription,
                                <Button
                                    icon={PlayIcon}
                                    tooltip={__('Run now')}
                                    aria-label={__('Run now')}
                                    className="mt-1 btn-ghost btn-sm"
                                    loading={running === 'verification'}
                                    onClick={() => run('verification')}
                                />,
                            )}
                        </ConfigRow>
                    )}
                </div>

                {can.managePostScripts && (
                    <HookScripts
                        postBackup={form.data.post_backup_script ?? ''}
                        postRestore={form.data.post_restore_script ?? ''}
                        errors={form.errors}
                        disabled={readOnly}
                        onChange={(field, value) => form.setData(field, value)}
                    />
                )}

                {can.manage && (
                    <div className="flex items-center justify-end border-t border-base-200/60 pt-6">
                        <Button type="submit" label={__('Save Backup Settings')} className="btn-primary" loading={form.processing} />
                    </div>
                )}
            </form>
        </Card>
    );
}
