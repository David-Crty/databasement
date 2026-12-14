import {
    ArrowTopRightOnSquareIcon,
    BoltIcon,
    CheckCircleIcon,
    EyeIcon,
    EyeSlashIcon,
    InformationCircleIcon,
    ServerStackIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline';
import { useState } from 'react';

import { store as testConnection } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerConnectionTestController';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';

import type { ConnectionPayload } from './connection-payload';
import type { FormErrors } from './types';

export interface ConnectionTestResult {
    success: boolean;
    message: string;
    details: {
        pingMs: number | null;
        output: string | null;
        sshTunnel: boolean;
        sftp: boolean;
        sshHost: string | null;
    };
}

interface ConnectionTestPanelProps {
    payload: () => ConnectionPayload;
    result: ConnectionTestResult | null;
    /** Clears the previous outcome; the returned callback drops an answer about a connection changed since. */
    onStart: () => (result: ConnectionTestResult) => void;
    onValidationError: (errors: FormErrors) => void;
    /** Only the agent reaches an agent-managed server. */
    hasAgent: boolean;
}

const NO_DETAILS: ConnectionTestResult['details'] = { pingMs: null, output: null, sshTunnel: false, sftp: false, sshHost: null };

/**
 * "Test Connection" for the server the form describes, and its outcome. A
 * verified connection unlocks the backup and notification sections.
 */
export function ConnectionTestPanel({ payload, result, onStart, onValidationError, hasAgent }: ConnectionTestPanelProps) {
    const test = useJsonAction<ConnectionPayload, ConnectionTestResult>(testConnection());
    const [showDetails, setShowDetails] = useState(false);

    if (hasAgent) {
        return (
            <Alert icon={InformationCircleIcon} className="mt-2 alert-info">
                {__('Connection testing is not available for agent-managed servers. The agent will test connectivity when running backups.')}
            </Alert>
        );
    }

    const run = () => {
        const onResult = onStart();
        setShowDetails(false);
        test.run(payload(), {
            onSuccess: onResult,
            onError: (errors) => {
                onResult({
                    success: false,
                    message: Object.values(errors)[0] ?? __('Please fill in all required connection fields.'),
                    details: NO_DETAILS,
                });
                onValidationError(errors);
            },
        }).catch(() => onResult({ success: false, message: __('Connection failed'), details: NO_DETAILS }));
    };

    const verified = result?.success === true;
    const output = verified ? result.details.output?.trim() : undefined;

    return (
        <>
            <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                    className={verified ? 'btn-success' : 'btn-outline btn-primary'}
                    icon={verified ? CheckCircleIcon : BoltIcon}
                    loading={test.processing}
                    onClick={run}
                    label={
                        verified
                            ? `${__('Connection Verified')}${result.details.pingMs ? ` (${result.details.pingMs}ms)` : ''}`
                            : __('Test Connection')
                    }
                />
                {output && (
                    <Button
                        className="btn-ghost btn-sm"
                        icon={showDetails ? EyeSlashIcon : EyeIcon}
                        label={showDetails ? __('Hide Details') : __('Show Details')}
                        onClick={() => setShowDetails((shown) => !shown)}
                    />
                )}
            </div>

            {result && !result.success && (
                <Alert icon={XCircleIcon} className="mt-2 alert-error">
                    <div>
                        <span className="font-bold">{__('Connection failed')}</span>
                        <p className="text-sm">{result.message}</p>
                        <Button
                            label={__('Troubleshooting Guide')}
                            href="https://david-crty.github.io/databasement/user-guide/database-servers/#troubleshooting-connection-issues"
                            newTab
                            className="mt-2 btn-ghost btn-sm"
                            icon={ArrowTopRightOnSquareIcon}
                        />
                    </div>
                </Alert>
            )}

            {verified && result.details.sshTunnel && (
                <Alert icon={ServerStackIcon} className="mt-2 alert-info">
                    {__('Connected via SSH tunnel through')} {result.details.sshHost}
                </Alert>
            )}
            {verified && !result.details.sshTunnel && result.details.sftp && (
                <Alert icon={ServerStackIcon} className="mt-2 alert-info">
                    {__('Connected via SFTP through')} {result.details.sshHost}
                </Alert>
            )}

            {showDetails && output && (
                <div className="mockup-code mt-2 max-h-64 w-full max-w-full overflow-auto overflow-x-auto text-sm">
                    {output.split('\n').map((line, index) => (
                        <pre key={index} className="!break-all !whitespace-pre-wrap">
                            <code>{line}</code>
                        </pre>
                    ))}
                </div>
            )}
        </>
    );
}
