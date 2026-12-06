import { Head } from '@inertiajs/react';

import { BackupSchedules, type BackupScheduleRow } from '@/components/configuration/backup-schedules';
import { BackupSettingsForm, type BackupSettings, type CompressionOption } from '@/components/configuration/backup-settings-form';
import { configurationLayout } from '@/layouts/configuration-layout';
import { __ } from '@/lib/i18n';

export interface Props {
    schedules: BackupScheduleRow[];
    settings: BackupSettings;
    cronDescriptions: { cleanup_cron: string; verify_files_cron: string };
    compressionOptions: CompressionOption[];
    can: { manage: boolean; createSchedule: boolean; managePostScripts: boolean };
}

export default function BackupConfiguration({ schedules, settings, cronDescriptions, compressionOptions, can }: Props) {
    return (
        <>
            <Head title={__('Configuration')} />

            <div className="grid gap-6">
                <BackupSchedules schedules={schedules} canCreate={can.createSchedule} />
                <BackupSettingsForm settings={settings} cronDescriptions={cronDescriptions} compressionOptions={compressionOptions} can={can} />
            </div>
        </>
    );
}

BackupConfiguration.layout = configurationLayout<Props>(() => __('Manage backup schedules and operation settings.'));
