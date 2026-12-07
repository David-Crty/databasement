import { ExclamationTriangleIcon, FingerPrintIcon, KeyIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { useEffect, useRef, useState } from 'react';

import { store as generateKey } from '@/actions/App/Http/Controllers/Web/DatabaseServer/SshKeyController';
import { CopyInput } from '@/components/copy-input';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { Textarea } from '@/components/ui/textarea';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';

import type { SectionProps, SshAuthType } from './types';

interface SshCredentialsProps extends SectionProps {
    /** A blank secret keeps the stored one. */
    credentialsOptional: boolean;
    /** The public key of a keypair just generated, shown once. */
    publicKey: string;
    /** Called with a new keypair's public key, or with '' once the private key is edited. */
    onPublicKeyChange: (publicKey: string) => void;
    onAuthTypeChange: () => void;
}

/**
 * How the tunnel authenticates: a password, or a private key pasted or
 * generated here.
 */
export function SshCredentials({ data, errors, update, credentialsOptional, publicKey, onPublicKeyChange, onAuthTypeChange }: SshCredentialsProps) {
    const generate = useJsonAction<{ name: string; ssh_host: string }, { privateKey: string; publicKey: string }>(generateKey());
    const target = `${data.ssh_config_mode}:${data.ssh_config_id ?? ''}:${data.ssh_auth_type}`;
    const generation = useRef(0);
    const [generationFailed, setGenerationFailed] = useState(false);
    useEffect(
        () => () => {
            generation.current += 1;
        },
        [target],
    );

    const runGenerate = () => {
        const request = generation.current;
        const isCurrent = () => request === generation.current;
        setGenerationFailed(false);

        generate
            .run(
                { name: data.name, ssh_host: data.ssh_host },
                {
                    onSuccess: (keypair) => {
                        if (!isCurrent()) {
                            return;
                        }

                        update({ ssh_private_key: keypair.privateKey, ssh_key_passphrase: '' });
                        onPublicKeyChange(keypair.publicKey);
                    },
                    onError: () => isCurrent() && setGenerationFailed(true),
                },
            )
            .catch(() => isCurrent() && setGenerationFailed(true));
    };

    const setAuthType = (authType: string) => {
        update({ ssh_auth_type: authType as SshAuthType });
        onAuthTypeChange();
    };

    return (
        <>
            <div>
                <div className="label mb-1 text-sm font-medium">{__('Authentication Method')}</div>
                <RadioCardGroup label={__('Authentication Method')} className="grid-cols-1 sm:grid-cols-2">
                    <RadioCard
                        name="ssh_auth_type"
                        value="password"
                        icon={KeyIcon}
                        label={__('Password')}
                        hint={__('Authenticate with a password')}
                        horizontal
                        checked={data.ssh_auth_type === 'password'}
                        onChange={setAuthType}
                    />
                    <RadioCard
                        name="ssh_auth_type"
                        value="key"
                        icon={FingerPrintIcon}
                        label={__('Private Key')}
                        hint={__('Authenticate with an SSH key')}
                        horizontal
                        checked={data.ssh_auth_type === 'key'}
                        onChange={setAuthType}
                    />
                </RadioCardGroup>
            </div>

            {data.ssh_auth_type === 'password' ? (
                <PasswordInput
                    label={__('SSH Password')}
                    placeholder={credentialsOptional ? __('Leave blank to keep current') : __('SSH Password')}
                    required={!credentialsOptional}
                    autoComplete="off"
                    value={data.ssh_password}
                    error={errors.ssh_password}
                    onChange={(event) => update({ ssh_password: event.target.value })}
                />
            ) : (
                <>
                    {publicKey !== '' ? (
                        <div className="space-y-3 rounded-lg border border-success bg-success/5 p-4">
                            <div className="flex items-start gap-3">
                                <CheckCircleIcon className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden="true" />
                                <div className="flex-1">
                                    <p className="font-semibold">{__('Keypair generated — copy your public key now')}</p>
                                    <p className="mt-0.5 text-sm opacity-80">{__('Add this line to ~/.ssh/authorized_keys on your SSH server.')}</p>
                                </div>
                            </div>
                            <Alert icon={ExclamationTriangleIcon} className="alert-soft py-2 alert-warning">
                                <span className="text-xs">
                                    {__('This is the only time the public key will be shown. It is not stored — copy it before leaving this page.')}
                                </span>
                            </Alert>
                            <CopyInput value={publicKey} />
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3 rounded-lg border border-base-300 bg-base-200 p-4 sm:flex-row sm:items-center">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                                <SparklesIcon className="h-5 w-5 text-primary" aria-hidden="true" />
                            </span>
                            <div className="flex-1">
                                <p className="text-sm font-semibold">{__('Generate a new Ed25519 keypair')}</p>
                                <p className="mt-0.5 text-xs opacity-70">
                                    {__("Don't have a key? Generate one and add the public part to ~/.ssh/authorized_keys on your SSH server.")}
                                </p>
                            </div>
                            <Button
                                className="btn-primary btn-sm sm:btn-md"
                                icon={SparklesIcon}
                                loading={generate.processing}
                                label={__('Generate')}
                                onClick={runGenerate}
                            />
                        </div>
                    )}
                    {generationFailed && <p className="text-sm text-error">{__('The keypair could not be generated.')}</p>}

                    <Textarea
                        label={publicKey !== '' ? __('Generated private key (will be saved encrypted)') : __('Or paste an existing private key')}
                        placeholder={credentialsOptional ? __('Leave blank to keep current') : __('Paste your private key here...')}
                        hint={__('OpenSSH format (begins with -----BEGIN OPENSSH PRIVATE KEY-----)')}
                        rows={3}
                        textareaClassName="font-mono text-xs"
                        required={!credentialsOptional}
                        value={data.ssh_private_key}
                        error={errors.ssh_private_key}
                        onChange={(event) => {
                            update({ ssh_private_key: event.target.value });

                            if (publicKey !== '') {
                                onPublicKeyChange('');
                            }
                        }}
                    />

                    {publicKey === '' && (
                        <PasswordInput
                            label={__('Key Passphrase')}
                            placeholder={__('Enter passphrase if key is encrypted')}
                            hint={__('Only required if your private key is encrypted')}
                            autoComplete="off"
                            value={data.ssh_key_passphrase}
                            error={errors.ssh_key_passphrase}
                            onChange={(event) => update({ ssh_key_passphrase: event.target.value })}
                        />
                    )}
                </>
            )}
        </>
    );
}
