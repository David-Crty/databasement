import { CheckCircleIcon, EyeSlashIcon, PencilSquareIcon, SignalIcon } from '@heroicons/react/24/outline';
import { useRef, useState } from 'react';

import { store as testSsh } from '@/actions/App/Http/Controllers/Web/DatabaseServer/SshConnectionTestController';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import type { ConnectionPayload } from './connection-payload';
import { SshCredentials } from './ssh-credentials';
import type { FormErrors, SectionProps, ServerFormData, SshConfigMode, SshConfigOption } from './types';

interface SshTunnelSectionProps extends SectionProps {
    sshConfigs: SshConfigOption[];
    /** SQLite reads its files over SFTP rather than through a tunnel. */
    sftp: boolean;
    payload: () => ConnectionPayload;
    onValidationError: (errors: FormErrors) => void;
}

const NEW_CONFIG: Partial<ServerFormData> = {
    ssh_config_id: null,
    ssh_host: '',
    ssh_port: '22',
    ssh_username: '',
    ssh_auth_type: 'password',
    ssh_compression: false,
};

const NO_SECRETS: Partial<ServerFormData> = { ssh_password: '', ssh_private_key: '', ssh_key_passphrase: '' };

interface SshTestResult {
    success: boolean;
    message: string;
}

/**
 * The SSH tunnel (or SFTP access for SQLite): a saved configuration or a new
 * one, its credentials, and "Test SSH".
 */
export function SshTunnelSection({ data, errors, update, sshConfigs, sftp, payload, onValidationError }: SshTunnelSectionProps) {
    const test = useJsonAction<ConnectionPayload, SshTestResult>(testSsh());
    const [result, setResult] = useState<SshTestResult | null>(null);
    const [publicKey, setPublicKey] = useState('');
    const [showFields, setShowFields] = useState(data.ssh_config_mode !== 'existing');
    const latestTest = useRef(0);

    const hasSshErrors = Object.keys(errors).some((field) => field.startsWith('ssh_'));
    const stored = data.ssh_config_mode === 'existing' ? sshConfigs.find((config) => config.value === data.ssh_config_id) : undefined;

    const clearResult = () => {
        latestTest.current += 1;
        setResult(null);
    };

    const reset = () => {
        clearResult();
        setPublicKey('');
    };

    const pickConfig = (id: string | undefined) => {
        const config = sshConfigs.find((option) => option.value === id);
        reset();

        if (!config) {
            update({ ssh_config_mode: 'existing', ssh_config_id: null });

            return;
        }

        update({
            ...NO_SECRETS,
            ssh_config_mode: 'existing',
            ssh_config_id: config.value,
            ssh_host: config.host,
            ssh_port: config.port,
            ssh_username: config.username,
            ssh_auth_type: config.authType,
            ssh_compression: config.compression,
        });
    };

    const setMode = (mode: string) => {
        if ((mode as SshConfigMode) === 'existing') {
            pickConfig(data.ssh_config_id ?? sshConfigs[0]?.value);
            setShowFields(false);

            return;
        }

        reset();
        setShowFields(true);
        update({ ...NEW_CONFIG, ...NO_SECRETS, ssh_config_mode: 'create' });
    };

    const runTest = () => {
        clearResult();
        const request = latestTest.current;
        const report = (outcome: SshTestResult) => request === latestTest.current && setResult(outcome);

        test.run(payload(), {
            onSuccess: report,
            onError: (validationErrors) => {
                report({
                    success: false,
                    message: Object.values(validationErrors)[0] ?? __('Please fill in all required SSH connection fields.'),
                });
                onValidationError(validationErrors);
            },
        }).catch(() => report({ success: false, message: __('Connection failed') }));
    };

    return (
        <div className="mt-4 rounded-lg border border-base-300 bg-base-200">
            <label className="flex cursor-pointer items-center gap-3 p-4">
                <input
                    type="checkbox"
                    role="switch"
                    className="toggle toggle-primary"
                    checked={data.ssh_enabled}
                    onChange={(event) => {
                        reset();
                        update({ ssh_enabled: event.target.checked });
                    }}
                />
                <span className="font-medium">{sftp ? __('Access via SSH (SFTP)') : __('Use SSH Tunnel')}</span>
            </label>

            {data.ssh_enabled && (
                <div className="space-y-4 rounded-b-lg border-t border-base-300 bg-base-100 p-4">
                    {sshConfigs.length > 0 && (
                        <>
                            <div>
                                <div className="label mb-1 text-sm font-medium">{__('SSH Configuration')}</div>
                                <RadioCardGroup label={__('SSH Configuration')} className="grid-cols-1 sm:grid-cols-2">
                                    <RadioCard
                                        name="ssh_config_mode"
                                        value="existing"
                                        label={__('Use existing')}
                                        hint={__('Select from saved configs')}
                                        horizontal
                                        checked={data.ssh_config_mode === 'existing'}
                                        onChange={setMode}
                                    />
                                    <RadioCard
                                        name="ssh_config_mode"
                                        value="create"
                                        label={__('Create new')}
                                        hint={__('Set up a new SSH config')}
                                        horizontal
                                        checked={data.ssh_config_mode === 'create'}
                                        onChange={setMode}
                                    />
                                </RadioCardGroup>
                            </div>

                            {data.ssh_config_mode === 'existing' && (
                                <Select
                                    label={__('Select SSH Configuration')}
                                    options={sshConfigs}
                                    required
                                    value={data.ssh_config_id ?? ''}
                                    onChange={(event) => pickConfig(event.target.value)}
                                    append={
                                        <Button
                                            className="join-item btn-neutral"
                                            icon={showFields ? EyeSlashIcon : PencilSquareIcon}
                                            label={showFields ? __('Hide') : __('Edit')}
                                            onClick={() => setShowFields((shown) => !shown)}
                                        />
                                    }
                                />
                            )}
                        </>
                    )}

                    {(showFields || hasSshErrors || data.ssh_config_mode !== 'existing' || sshConfigs.length === 0) && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                                <Input
                                    className="sm:col-span-3"
                                    label={__('SSH Host')}
                                    placeholder={__('bastion.example.com')}
                                    required
                                    value={data.ssh_host}
                                    error={errors.ssh_host}
                                    onChange={(event) => update({ ssh_host: event.target.value })}
                                />
                                <Input
                                    className="sm:col-span-1"
                                    label={__('Port')}
                                    placeholder="22"
                                    type="number"
                                    min="1"
                                    max="65535"
                                    required
                                    value={data.ssh_port}
                                    error={errors.ssh_port}
                                    onChange={(event) => update({ ssh_port: event.target.value })}
                                />
                                <Input
                                    className="sm:col-span-2"
                                    label={__('Username')}
                                    placeholder={__('ssh_user')}
                                    required
                                    autoComplete="off"
                                    value={data.ssh_username}
                                    error={errors.ssh_username}
                                    onChange={(event) => update({ ssh_username: event.target.value })}
                                />
                            </div>

                            <Toggle
                                className="toggle-primary toggle-sm"
                                label={__('Enable compression')}
                                hint={__('Speeds up backups over slow links, at the cost of extra CPU on both ends.')}
                                checked={data.ssh_compression}
                                onChange={(checked) => update({ ssh_compression: checked })}
                            />

                            <SshCredentials
                                data={data}
                                errors={errors}
                                update={update}
                                credentialsOptional={stored?.authType === data.ssh_auth_type}
                                publicKey={publicKey}
                                onPublicKeyChange={(key) => {
                                    clearResult();
                                    setPublicKey(key);
                                }}
                                onAuthTypeChange={clearResult}
                            />
                        </div>
                    )}

                    <hr className="border-t-[length:var(--border)] border-base-content/10" />

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            className={cn('btn-sm', result?.success ? 'btn-success' : 'btn-outline')}
                            icon={result?.success ? CheckCircleIcon : SignalIcon}
                            loading={test.processing}
                            label={result?.success ? __('Connected') : __('Test SSH')}
                            onClick={runTest}
                        />
                        {result && !result.success && <span className="text-xs text-error">{result.message}</span>}
                    </div>
                </div>
            )}
        </div>
    );
}
