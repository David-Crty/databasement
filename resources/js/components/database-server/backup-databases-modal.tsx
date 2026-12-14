import { ExclamationTriangleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { store as backup } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerBackupController';
import { index as backupDatabases } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerBackupDatabaseController';
import { BackupIcon } from '@/components/database-server/backup-icons';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';

/** `BackupDatabaseOptionsQuery::forServer()`. */
interface Configuration {
    id: string;
    label: string;
    source: 'configured' | 'server' | 'history';
    databases: string[];
    problem: 'unlisted' | 'empty' | 'no-history' | null;
    detail: string | null;
}

/**
 * A one-off backup of some of the databases each backup configuration of a
 * server covers. The configurations themselves are left untouched.
 */
export function BackupDatabasesModal({ server, onClose }: { server: { id: string; name: string } | null; onClose: () => void }) {
    return (
        <Modal
            open={server !== null}
            onClose={onClose}
            title={__('Backup selected databases')}
            subtitle={server?.name}
            separator
            boxClassName="max-w-2xl overflow-visible"
        >
            {server && <Picker key={server.id} serverId={server.id} onClose={onClose} />}
        </Modal>
    );
}

function Picker({ serverId, onClose }: { serverId: string; onClose: () => void }) {
    const listing = useJsonAction<Record<string, never>, { configurations: Configuration[] }>();
    const [configurations, setConfigurations] = useState<Configuration[] | null>(null);
    const [selections, setSelections] = useState<Record<string, string[]>>({});
    const [error, setError] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);
    const [listingFailed, setListingFailed] = useState(false);
    const open = useRef(true);

    useEffect(() => {
        open.current = true;

        return () => {
            open.current = false;
        };
    }, []);

    const list = () => {
        listing
            .run({}, { route: backupDatabases(serverId), onSuccess: (result) => setConfigurations(result.configurations) })
            .catch(() => setListingFailed(true));
    };

    const retry = () => {
        setListingFailed(false);
        list();
    };

    useEffect(() => {
        list();
        // Listed once per opening.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const submit = () => {
        router.visit(backup(serverId), {
            data: {
                databases: Object.fromEntries((configurations ?? []).map((configuration) => [configuration.id, selections[configuration.id] ?? []])),
            },
            preserveScroll: true,
            preserveState: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => open.current && onClose(),
            onError: (errors) => setError(errors.databases ?? null),
        });
    };

    return (
        <>
            {listingFailed ? (
                <Alert
                    icon={XCircleIcon}
                    className="alert-error"
                    title={__('The databases could not be listed.')}
                    actions={<Button label={__('Retry')} className="btn-sm" onClick={retry} />}
                />
            ) : configurations === null ? (
                <div className="flex items-center justify-center gap-2 py-8 text-base-content/70">
                    <Spinner className="loading-sm" />
                    <span>{__('Listing databases…')}</span>
                </div>
            ) : (
                <div className="space-y-6">
                    <p className="text-sm text-base-content/70">
                        {__(
                            'Pick the databases to back up now. The backup configurations are not changed, so scheduled backups keep their full scope.',
                        )}
                    </p>

                    {configurations.map((configuration) =>
                        configuration.problem ? (
                            <div key={configuration.id}>
                                <div className="mb-2 text-sm font-semibold">{configuration.label}</div>
                                <Alert
                                    icon={ExclamationTriangleIcon}
                                    className="alert-soft text-sm alert-warning"
                                    title={
                                        configuration.problem === 'unlisted'
                                            ? __('The databases could not be listed: :message', { message: configuration.detail ?? '' })
                                            : configuration.problem === 'no-history'
                                              ? __(
                                                    'No database has been backed up with this configuration yet. Run Backup now once so the agent lists them.',
                                                )
                                              : __('No database matches this backup configuration.')
                                    }
                                />
                            </div>
                        ) : (
                            <Choices
                                key={configuration.id}
                                label={configuration.label}
                                options={configuration.databases.map((name) => ({ value: name, label: name }))}
                                value={selections[configuration.id] ?? []}
                                onChange={(names) => setSelections((current) => ({ ...current, [configuration.id]: names }))}
                                hint={
                                    configuration.source === 'history'
                                        ? __(
                                              'This server is reached through an agent, so the list shows the databases this configuration has backed up before.',
                                          )
                                        : undefined
                                }
                            />
                        ),
                    )}

                    {error && <div className="text-sm text-error">{error}</div>}
                </div>
            )}

            <div className="modal-action">
                <Button label={__('Cancel')} onClick={onClose} />
                <Button
                    label={__('Backup now')}
                    icon={BackupIcon}
                    className="btn-primary"
                    loading={processing}
                    disabled={configurations === null || processing}
                    onClick={submit}
                />
            </div>
        </>
    );
}
