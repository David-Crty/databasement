import { BookOpenIcon, InformationCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useForm } from '@inertiajs/react';
import type { UrlMethodPair } from '@inertiajs/core';
import { useState, type ComponentType, type FormEvent } from 'react';

import { store as testConnection } from '@/actions/App/Http/Controllers/Web/Volume/VolumeConnectionTestController';
import { ConnectionTest } from '@/components/connection-test';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { VOLUME_TYPE_ICONS, type VolumeTypeValue } from '@/components/volume-type-icon';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';
import { surfaceValidationErrors } from '@/lib/validation-feedback';
import { index } from '@/routes/volumes';

import type { ConnectorProps, VolumeConfig } from './connector-field';
import { AzureConnector } from './connectors/azure';
import { FtpConnector } from './connectors/ftp';
import { GdriveConnector } from './connectors/gdrive';
import { LocalConnector } from './connectors/local';
import { S3Connector } from './connectors/s3';
import { SftpConnector } from './connectors/sftp';
import { SmbConnector } from './connectors/smb';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface VolumeTypeOption {
    value: VolumeTypeValue;
    label: string;
    description: string;
    docsUrl: string;
    defaults: VolumeConfig;
    credentialFields: string[];
}

export interface EditedVolume {
    id: string;
    name: string;
    type: VolumeTypeValue;
    config: VolumeConfig;
    maxStorageGb: string | null;
    storageLimitNotifyOnly: boolean;
    locked: boolean;
}

const CONNECTORS: Record<VolumeTypeValue, ComponentType<ConnectorProps>> = {
    local: LocalConnector,
    s3: S3Connector,
    sftp: SftpConnector,
    ftp: FtpConnector,
    azure: AzureConnector,
    smb: SmbConnector,
    gdrive: GdriveConnector,
};

interface VolumeFormProps {
    types: VolumeTypeOption[];
    action: UrlMethodPair;
    submitLabel: string;
    volume?: EditedVolume;
}

/**
 * The create and edit form. Each type keeps its own config while the user
 * switches between them, and only the chosen type's config is sent.
 */
export function VolumeForm({ types, action, submitLabel, volume }: VolumeFormProps) {
    const [configs, setConfigs] = useState<Record<string, VolumeConfig>>(() =>
        Object.fromEntries(types.map((type) => [type.value, type.value === volume?.type ? volume.config : type.defaults])),
    );
    const form = useForm<{ name: string; type: VolumeTypeValue; max_storage_gb: string; storage_limit_notify_only: boolean; config?: VolumeConfig }>({
        name: volume?.name ?? '',
        type: volume?.type ?? ('local' as VolumeTypeValue),
        max_storage_gb: volume?.maxStorageGb ?? '',
        storage_limit_notify_only: volume?.storageLimitNotifyOnly ?? false,
    });
    useClearErrorsOnChange(form);

    const editing = volume !== undefined;
    const locked = volume?.locked ?? false;
    const selected = types.find((type) => type.value === form.data.type) ?? types[0];
    const config = configs[form.data.type] ?? {};
    const Connector = CONNECTORS[form.data.type];

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({ ...data, config }));
        form.submit(action, { onError: surfaceValidationErrors });
    };

    return (
        <form onSubmit={submit} className="space-y-6" noValidate>
            <div className="space-y-4">
                <h3 className="text-lg font-semibold">{__('Basic Information')}</h3>

                <Input
                    label={__('Volume Name')}
                    placeholder={__('e.g., Production S3 Bucket')}
                    required
                    value={form.data.name}
                    error={form.errors.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                />

                <Input
                    label={__('Maximum storage (GB)')}
                    hint={__(
                        'Optional. A backup that would push this volume’s total size over the limit is rejected before uploading — no snapshots are deleted automatically. Free up space by removing old snapshots, or enable notify-only to keep backing up. Leave empty for no limit.',
                    )}
                    placeholder={__('e.g., 10')}
                    type="number"
                    step="0.1"
                    min="0"
                    suffix="GB"
                    value={form.data.max_storage_gb}
                    error={form.errors.max_storage_gb}
                    onChange={(event) => form.setData('max_storage_gb', event.target.value)}
                />

                {form.data.max_storage_gb !== '' && (
                    <Checkbox
                        label={__('When the storage limit is reached, only notify — don’t block backups')}
                        hint={__('Upload the backup anyway and send a notification instead of failing it.')}
                        checked={form.data.storage_limit_notify_only}
                        onChange={(checked) => form.setData('storage_limit_notify_only', checked)}
                    />
                )}

                <div>
                    <div className="label-text label mb-2 font-semibold">{__('Storage Type')}</div>
                    <RadioCardGroup label={__('Storage Type')} className="grid-cols-2 sm:grid-cols-4 xl:grid-cols-7">
                        {types.map((type) => (
                            <RadioCard
                                key={type.value}
                                name="type"
                                value={type.value}
                                label={type.label}
                                icon={VOLUME_TYPE_ICONS[type.value]}
                                checked={form.data.type === type.value}
                                disabled={editing}
                                onChange={(value) => form.setData('type', value as VolumeTypeValue)}
                            />
                        ))}
                    </RadioCardGroup>
                </div>

                {selected && (
                    <Alert
                        icon={InformationCircleIcon}
                        className="alert-vertical rounded-md alert-info sm:alert-horizontal"
                        actions={<Button label={__('Learn more')} href={selected.docsUrl} newTab icon={BookOpenIcon} className="btn-sm" />}
                    >
                        {selected.description}
                    </Alert>
                )}
            </div>

            <hr className="my-5 border-t-[length:var(--border)] border-base-content/10" />

            <div className="space-y-4">
                <h3 className="text-lg font-semibold">{__('Configuration')}</h3>

                <Connector
                    config={config}
                    errors={form.errors as Partial<Record<string, string>>}
                    locked={locked}
                    editing={editing}
                    onChange={(field, value) => {
                        setConfigs((current) => ({ ...current, [form.data.type]: { ...config, [field]: value } }));
                        form.clearErrors(`config.${field}` as never);
                    }}
                />

                {form.errors.config && (
                    <Alert icon={XCircleIcon} className="alert-error">
                        {form.errors.config}
                    </Alert>
                )}

                <ConnectionTest route={testConnection()} payload={() => ({ type: form.data.type, config, volume_id: volume?.id ?? '' })} />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4">
                <Button href={index.url()} className="btn-ghost" label={__('Cancel')} />
                <Button type="submit" className="btn-primary" loading={form.processing} label={submitLabel} />
            </div>
        </form>
    );
}
