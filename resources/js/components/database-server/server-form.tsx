import { CheckIcon } from '@heroicons/react/24/outline';
import { router, useForm } from '@inertiajs/react';
import type { FormDataErrors, UrlMethodPair } from '@inertiajs/core';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { store as discoverDatabases } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseDiscoveryController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { showToast } from '@/components/ui/toaster';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';
import { surfaceValidationErrors } from '@/lib/validation-feedback';
import { index } from '@/routes/database-servers';

import { AgentSection } from './agent-section';
import { BackupsSection } from './backups-section';
import { connectionPayload, submittedData, type ConnectionPayload } from './connection-payload';
import { ConnectionSection } from './connection-section';
import type { ConnectionTestResult } from './connection-test-panel';
import { FormSection } from './form-section';
import { NotificationsSection } from './notifications-section';
import type { BackupEntry, EditedServer, FormErrors, SelectionMode, ServerFormData, ServerFormOptions } from './types';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

/** A change to any of these makes a verified connection unverified. */
const CONNECTION_FIELDS: (keyof ServerFormData)[] = ['database_type', 'use_agent', 'ssh_enabled', 'ssh_config_mode', 'ssh_config_id'];

function newServer(newBackup: BackupEntry): ServerFormData {
    return {
        name: '',
        description: '',
        database_type: '',
        host: '',
        port: '3306',
        username: '',
        password: '',
        auth_source: '',
        srv_enabled: false,
        connection_options: '',
        ssl_enabled: false,
        connection_database: '',
        dump_flags: '',
        dump_format: 'plain',
        dump_privileges: false,
        agent_id: null,
        use_agent: false,
        backups_enabled: true,
        notification_trigger: 'failure',
        notification_channel_selection: 'all',
        notification_channel_ids: [],
        ssh_enabled: false,
        ssh_config_mode: 'create',
        ssh_config_id: null,
        ssh_host: '',
        ssh_port: '22',
        ssh_username: '',
        ssh_auth_type: 'password',
        ssh_compression: false,
        ssh_password: '',
        ssh_private_key: '',
        ssh_key_passphrase: '',
        backups: [newBackup],
        return_url: '',
    };
}

function editedServer(server: EditedServer, returnUrl: string): ServerFormData {
    return {
        ...server.values,
        password: '',
        ssh_password: '',
        ssh_private_key: '',
        ssh_key_passphrase: '',
        use_agent: server.values.agent_id !== null,
        return_url: returnUrl,
    };
}

interface ServerFormProps {
    options: ServerFormOptions;
    action: UrlMethodPair;
    submitLabel: string;
    server?: EditedServer;
    returnUrl?: string;
}

/**
 * The create and edit form of a database server. One `useForm` holds every
 * field; each section renders and changes its own part of it.
 */
export function ServerForm({ options, action, submitLabel, server, returnUrl = '' }: ServerFormProps) {
    const form = useForm<ServerFormData>(() => (server ? editedServer(server, returnUrl) : newServer(options.newBackup)));
    useClearErrorsOnChange(form);
    const discovery = useJsonAction<ConnectionPayload, { databases: string[] }>(discoverDatabases());
    const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
    const [databases, setDatabases] = useState<string[]>([]);
    const connection = useRef(0);

    const data = form.data;
    const editing = server !== undefined;
    const type = options.types.find((option) => option.value === data.database_type);
    const hasAgent = data.use_agent && Boolean(data.agent_id);
    const errors = form.errors as FormErrors;
    const payload = () => connectionPayload(form.data, server?.id);

    const update = (patch: Partial<ServerFormData>) => {
        if (CONNECTION_FIELDS.some((field) => field in patch && patch[field] !== data[field])) {
            connection.current += 1;
            setTestResult(null);
        }

        if (patch.database_type !== undefined && patch.database_type !== data.database_type) {
            setDatabases([]);
        }

        form.setData((current) => ({ ...current, ...patch }));
    };

    const loadDatabases = () => {
        const request = connection.current;
        const isCurrent = () => request === connection.current;

        discovery
            .run(payload(), { onSuccess: (result) => isCurrent() && setDatabases(result.databases) })
            .catch(() => isCurrent() && setDatabases([]));
    };

    // The edit page lists the server's databases once it opens.
    const [loadOnOpen] = useState(() => editing && (type?.discoversDatabases ?? false) && !hasAgent);
    const load = useRef(loadDatabases);
    useEffect(() => {
        load.current = loadDatabases;
    });
    useEffect(() => {
        if (loadOnOpen) {
            load.current();
        }
    }, [loadOnOpen]);

    const onTestStart = () => {
        const request = ++connection.current;
        setTestResult(null);
        setDatabases([]);

        return (result: ConnectionTestResult) => {
            if (request !== connection.current) {
                return;
            }

            setTestResult(result);

            if (result.success && type?.discoversDatabases) {
                load.current();
            }
        };
    };

    const onSelectionModeChange = (mode: SelectionMode) => {
        if (mode !== 'all' && databases.length === 0 && editing && type?.discoversDatabases && !hasAgent) {
            loadDatabases();
        }
    };

    const onValidationError = (validationErrors: FormErrors) => {
        form.clearErrors();
        form.setError(validationErrors as FormDataErrors<ServerFormData>);
        surfaceValidationErrors(validationErrors);
    };

    const refresh = (prop: 'volumes' | 'schedules', message: string) => {
        router.reload({ only: [prop], onSuccess: () => showToast({ type: 'success', message, description: null }) });
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((values) => submittedData(values) as ServerFormData);
        form.submit(action, { preserveScroll: true, onError: surfaceValidationErrors });
    };

    const unlocked = testResult?.success === true || hasAgent || editing;
    const showConfigurations = unlocked || (type?.identifiesDatabasesByPath ?? false);
    const section = { data, errors, update };

    return (
        <form onSubmit={submit} className="space-y-6" noValidate>
            <FormSection step={1} title={__('Basic Information')}>
                <div className="space-y-4">
                    <Input
                        label={__('Server Name')}
                        placeholder={__('e.g., Production MySQL Server')}
                        hint={__('A friendly name to identify this server')}
                        required
                        value={data.name}
                        error={errors.name}
                        onChange={(event) => update({ name: event.target.value })}
                    />
                    <Textarea
                        label={__('Description')}
                        placeholder={__('Brief description of this database server')}
                        hint={__("Notes for your team about this server's purpose")}
                        rows={2}
                        value={data.description}
                        error={errors.description}
                        onChange={(event) => update({ description: event.target.value })}
                    />
                    <AgentSection {...section} agents={options.agents} volumes={options.volumes} />
                </div>
            </FormSection>

            <ConnectionSection
                {...section}
                types={options.types}
                sshConfigs={options.sshConfigs}
                editing={editing}
                hasAgent={hasAgent}
                payload={payload}
                testResult={testResult}
                onTestStart={onTestStart}
                onValidationError={onValidationError}
            />

            {type && (
                <BackupsSection
                    {...section}
                    type={type}
                    options={options}
                    showToggle={unlocked}
                    showConfigurations={showConfigurations}
                    hasAgent={hasAgent}
                    databases={{ names: databases, loading: discovery.processing }}
                    onSelectionModeChange={onSelectionModeChange}
                    onRefreshVolumes={() => refresh('volumes', __('Volume list refreshed.'))}
                    onRefreshSchedules={() => refresh('schedules', __('Schedule list refreshed.'))}
                />
            )}

            {showConfigurations && <NotificationsSection {...section} step={data.backups_enabled ? 4 : 3} channels={options.notificationChannels} />}

            <div className="flex flex-col-reverse items-center justify-end gap-3 pt-4 sm:flex-row">
                <Button className="w-full btn-ghost sm:w-auto" href={index.url()} label={__('Cancel')} />
                <Button type="submit" className="w-full btn-primary sm:w-auto" icon={CheckIcon} loading={form.processing} label={submitLabel} />
            </div>
        </form>
    );
}
