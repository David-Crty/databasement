import {
    ArchiveBoxArrowDownIcon,
    ArrowPathIcon,
    ArrowRightIcon,
    ClockIcon,
    Cog6ToothIcon,
    FolderIcon,
    PlusIcon,
    ServerStackIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';

import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { isComplete, resolvePath, retentionSummary, selectionSummary } from '@/lib/backup-summary';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { create as createVolume } from '@/routes/volumes';
import { backup as backupConfiguration } from '@/routes/configuration';

import type { BackupPartProps } from './backup-card-props';
import { BackupDatabaseSelection, type DatabaseList } from './backup-database-selection';
import { BackupPaths } from './backup-paths';
import { BackupRetention } from './backup-retention';
import { BackupSummary } from './backup-summary';
import { SubgroupHeading } from './form-section';
import type { BackupEntry, ScheduleOption, SelectionMode, VolumeOption } from './types';

export interface BackupCardProps extends BackupPartProps {
    position: number;
    /** The last card cannot be removed. */
    removable: boolean;
    onRemove: () => void;
    volumes: VolumeOption[];
    schedules: ScheduleOption[];
    datePlaceholders: Record<string, string>;
    defaults: BackupEntry;
    useAgent: boolean;
    hasAgent: boolean;
    sshEnabled: boolean;
    databases: DatabaseList;
    onSelectionModeChange: (mode: SelectionMode) => void;
    onRefreshVolumes: () => void;
    onRefreshSchedules: () => void;
}

/**
 * One backup configuration: what to back up, where, when, and how long to
 * keep it, with a summary of the plan.
 */
export function BackupCard(props: BackupCardProps) {
    const { entry, type, onChange, error, position, removable, onRemove, volumes, schedules, datePlaceholders, useAgent } = props;

    const path = resolvePath(entry.path, datePlaceholders);
    const volumeNames = volumes.filter((volume) => entry.volume_ids.includes(volume.value)).map((volume) => volume.name);
    const where = volumeNames.length > 0 ? volumeNames.join(', ') : null;
    const when = schedules.find((schedule) => schedule.value === entry.backup_schedule_id)?.summary ?? null;
    const what = selectionSummary(entry, type);
    const keep = retentionSummary(entry);
    const label = where && when ? [`${when} → ${where}`, what, keep].filter(Boolean).join(' · ') : __('New backup configuration');

    const volumeOptions = volumes.map((volume) => {
        const unavailable = useAgent && volume.local;

        return {
            value: volume.value,
            label: unavailable ? `${volume.label} — ${__('not available for remote agents')}` : volume.label,
            disabled: unavailable,
        };
    });

    return (
        <article aria-label={__('Backup #:num', { num: position })} className="relative rounded-xl border border-base-300 bg-base-200/40 p-4 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <ArchiveBoxArrowDownIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                        <p className="text-sm font-semibold">{label}</p>
                        <p className="text-xs text-base-content/60">{__('Backup #:num', { num: position })}</p>
                    </div>
                </div>
                {removable && (
                    <Button
                        className="shrink-0 btn-ghost text-error btn-sm"
                        icon={TrashIcon}
                        tooltip={__('Remove this backup configuration')}
                        onClick={onRemove}
                    />
                )}
            </div>

            <div className="space-y-6">
                {type.identifiesDatabasesByPath && <BackupPaths {...props} sshEnabled={props.sshEnabled} />}
                {type.discoversDatabases && (
                    <BackupDatabaseSelection {...props} hasAgent={props.hasAgent} onModeChange={props.onSelectionModeChange} />
                )}

                <div className={cn('space-y-3', type.discoversDatabases && 'border-t border-base-200 pt-6')}>
                    <SubgroupHeading icon={ServerStackIcon}>{__('Where to store')}</SubgroupHeading>
                    <Choices
                        label={__('Storage Volumes')}
                        placeholder={__('Select one or more storage volumes')}
                        hint={__('The database is dumped once and uploaded to every selected volume')}
                        icon={ServerStackIcon}
                        required
                        options={volumeOptions}
                        value={entry.volume_ids}
                        error={error('volume_ids')}
                        onChange={(ids) => onChange({ volume_ids: ids })}
                        append={
                            <>
                                <Button
                                    className="join-item btn-ghost"
                                    icon={ArrowPathIcon}
                                    tooltip={__('Refresh volume list')}
                                    onClick={props.onRefreshVolumes}
                                />
                                <Button
                                    className="join-item btn-ghost"
                                    icon={PlusIcon}
                                    tooltip={__('Create new volume')}
                                    href={createVolume.url()}
                                    newTab
                                    aria-label={__('Create new volume')}
                                />
                            </>
                        }
                    />
                    <div>
                        <Input
                            label={__('Subfolder Path')}
                            placeholder={__('e.g., backups/{year}/{month}/{day}')}
                            icon={FolderIcon}
                            value={entry.path}
                            error={error('path')}
                            onChange={(event) => onChange({ path: event.target.value })}
                        />
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="text-xs text-base-content/50">{__('Available variables:')}</span>
                            {Object.keys(datePlaceholders).map((variable) => (
                                <code
                                    key={variable}
                                    className="inline-flex items-center rounded border border-base-300 bg-base-200/60 px-1.5 py-0.5 font-mono text-[11px] text-base-content/70"
                                >
                                    {variable}
                                </code>
                            ))}
                        </div>
                        {path && (
                            <div className="mt-2 flex items-center gap-2 rounded-md border border-base-200 bg-base-200/40 px-3 py-1.5">
                                <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-base-content/40" aria-hidden="true" />
                                <span className="font-mono text-xs text-base-content/70">{path}</span>
                                <span className="ml-1 text-xs text-base-content/40">{__('(resolved today)')}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-3 border-t border-base-200 pt-6">
                    <SubgroupHeading icon={ClockIcon}>{__('When to run')}</SubgroupHeading>
                    <Select
                        label={__('Backup Schedule')}
                        options={schedules}
                        placeholder={__('Select a schedule')}
                        icon={ClockIcon}
                        required
                        value={entry.backup_schedule_id}
                        error={error('backup_schedule_id')}
                        onChange={(event) => onChange({ backup_schedule_id: event.target.value })}
                        append={
                            <>
                                <Button
                                    className="join-item btn-ghost"
                                    icon={ArrowPathIcon}
                                    tooltip={__('Refresh schedule list')}
                                    onClick={props.onRefreshSchedules}
                                />
                                <Button
                                    className="join-item btn-ghost"
                                    icon={Cog6ToothIcon}
                                    tooltip={__('Manage schedules')}
                                    href={backupConfiguration.url()}
                                    newTab
                                    aria-label={__('Manage schedules')}
                                />
                            </>
                        }
                    />
                </div>

                <BackupRetention {...props} />

                <div className="border-t border-base-200 pt-6">
                    <BackupSummary summary={{ complete: isComplete(entry, type), what, where, path, when, keep }} />
                </div>
            </div>
        </article>
    );
}
