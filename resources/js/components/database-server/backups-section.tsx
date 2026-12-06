import { PlusIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';
import { __ } from '@/lib/i18n';

import { BackupCard } from './backup-card';
import type { DatabaseList } from './backup-database-selection';
import { FormSection } from './form-section';
import type { BackupEntry, DatabaseTypeOption, SectionProps, SelectionMode, ServerFormOptions } from './types';

interface BackupsSectionProps extends SectionProps {
    type: DatabaseTypeOption;
    options: ServerFormOptions;
    /** Whether the "Enable Scheduled Backups" switch is offered yet. */
    showToggle: boolean;
    /** Whether the backup configurations are offered yet. */
    showConfigurations: boolean;
    hasAgent: boolean;
    databases: DatabaseList;
    onSelectionModeChange: (mode: SelectionMode) => void;
    onRefreshVolumes: () => void;
    onRefreshSchedules: () => void;
}

let lastCardKey = 0;
const newCardKey = () => `new-${++lastCardKey}`;

/**
 * Scheduled backups on or off, and the list of backup configurations.
 */
export function BackupsSection({ data, errors, update, type, options, showToggle, showConfigurations, ...rest }: BackupsSectionProps) {
    const [cardKeys, setCardKeys] = useState(() => data.backups.map((entry) => entry.id ?? newCardKey()));

    const removeBackup = (index: number) => {
        setCardKeys(cardKeys.filter((_, position) => position !== index));
        update({ backups: data.backups.filter((_, position) => position !== index) });
    };

    const addBackup = () => {
        setCardKeys([...cardKeys, newCardKey()]);
        update({ backups: [...data.backups, options.newBackup] });
    };

    const setBackup = (index: number, patch: Partial<BackupEntry>) =>
        update({ backups: data.backups.map((backup, position) => (position === index ? { ...backup, ...patch } : backup)) });

    return (
        <>
            {showToggle && (
                <FormSection>
                    <Toggle
                        className="toggle-primary"
                        label={__('Enable Scheduled Backups')}
                        hint={__('When disabled, this server will be skipped during scheduled backup runs')}
                        checked={data.backups_enabled}
                        onChange={(checked) => update({ backups_enabled: checked })}
                    />
                </FormSection>
            )}

            {showConfigurations && data.backups_enabled && (
                <FormSection
                    step={3}
                    title={__('Backup Configurations')}
                    subtitle={__('Attach one or more backup configurations — each with its own schedule, volume, retention, and database selection.')}
                >
                    <div className="space-y-4">
                        {errors.backups && <p className="text-sm text-error">{errors.backups}</p>}
                        {data.backups.map((entry, index) => (
                            <BackupCard
                                key={cardKeys[index]}
                                cardKey={cardKeys[index] ?? String(index)}
                                entry={entry}
                                type={type}
                                position={index + 1}
                                removable={data.backups.length > 1}
                                onRemove={() => removeBackup(index)}
                                onChange={(patch) => setBackup(index, patch)}
                                error={(field) => errors[`backups.${index}.${field}`] ?? errors[`backups.${index}.${field}.0`]}
                                volumes={options.volumes}
                                schedules={options.schedules}
                                datePlaceholders={options.datePlaceholders}
                                defaults={options.newBackup}
                                useAgent={data.use_agent}
                                sshEnabled={data.ssh_enabled}
                                {...rest}
                            />
                        ))}

                        <div className="flex justify-center pt-2">
                            <Button
                                className="btn-outline btn-primary"
                                icon={PlusIcon}
                                label={__('Add another backup configuration')}
                                onClick={addBackup}
                            />
                        </div>
                    </div>
                </FormSection>
            )}
        </>
    );
}
