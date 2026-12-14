import { ServerStackIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { show as restorableSnapshot } from '@/actions/App/Http/Controllers/Web/Restore/RestorableSnapshotController';
import { store } from '@/actions/App/Http/Controllers/Web/Restore/RestoreController';
import { show as restoreTarget } from '@/actions/App/Http/Controllers/Web/Restore/RestoreTargetController';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { RestoreIcon } from '@/components/restore/restore-icons';
import { RestoreDestination, emptyDestination, type DestinationValues } from '@/components/restore/restore-destination';
import { RestoreSummary } from '@/components/restore/restore-summary';
import { SnapshotPicker, type RestorableSnapshot, type RestoreTargetSummary } from '@/components/restore/snapshot-picker';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Select, type SelectOption } from '@/components/ui/select';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { surfaceValidationErrors } from '@/lib/validation-feedback';
import { Badge } from '@/components/ui/badge';

/** What a restore row hands the wizard to run the restore again. */
export interface RestoreRerun {
    snapshotId: string;
    targetServerId: string;
    schemaName: string;
    snapshotFileId: string | null;
    options: { forceDatabase: boolean; ownerUser: string; parallelRestore: boolean };
}

/**
 * How the wizard opens: onto a given server (pick a snapshot, then the
 * database), from a given snapshot (pick the destination), or from scratch
 * (pick both), optionally prefilled to run a past restore again.
 */
export type RestoreWizardRequest =
    { mode: 'server'; targetServerId: string } | { mode: 'snapshot'; snapshotId: string } | { mode: 'new'; rerun?: RestoreRerun };

/** RestoreTargetController@show. */
interface TargetDetails {
    target: { id: string; name: string; type: DatabaseTypeValue; typeLabel: string };
    databases: string[];
    schemaName: string | null;
    files: SelectOption[];
}

/** RestorableSnapshotController@show. */
interface SnapshotDetails {
    snapshot: RestorableSnapshot;
    targets: SelectOption[];
}

/**
 * The restore wizard. Self-contained: it reads what it offers from JSON
 * endpoints and submits to `restores.store`, which reloads the host page with
 * a toast, so any page can open it. Pass a request to open, null to close.
 */
export function RestoreWizard({ request, onClose }: { request: RestoreWizardRequest | null; onClose: () => void }) {
    return (
        <Modal open={request !== null} onClose={onClose} label={__('Restore Database')} boxClassName="max-w-3xl w-11/12">
            {request && <WizardBody key={JSON.stringify(request)} request={request} onClose={onClose} />}
        </Modal>
    );
}

function WizardBody({ request, onClose }: { request: RestoreWizardRequest; onClose: () => void }) {
    const snapshotAction = useJsonAction<Record<string, never>, SnapshotDetails>(restorableSnapshot(''));
    const targetAction = useJsonAction<{ snapshot_id: string }, TargetDetails>(restoreTarget(''));
    const rerun = request.mode === 'new' ? request.rerun : undefined;
    const [step, setStep] = useState<'pick' | 'destination'>(request.mode === 'snapshot' || rerun ? 'destination' : 'pick');
    const [pickerKey, setPickerKey] = useState(0);
    const [lockedTarget, setLockedTarget] = useState<RestoreTargetSummary | null>(null);
    const [snapshot, setSnapshot] = useState<RestorableSnapshot | null>(null);
    const [targets, setTargets] = useState<SelectOption[]>([]);
    const [target, setTarget] = useState<TargetDetails | null>(null);
    const [fileId, setFileId] = useState<string | null>(null);
    const [values, setValues] = useState<DestinationValues>(() =>
        rerun
            ? {
                  target_server_id: rerun.targetServerId,
                  schema_name: rerun.schemaName,
                  force_database: rerun.options.forceDatabase,
                  owner_user: rerun.options.ownerUser,
                  parallel_restore: rerun.options.parallelRestore,
              }
            : emptyDestination(),
    );
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [processing, setProcessing] = useState(false);
    const targetRequest = useRef(0);
    const snapshotRequest = useRef(0);

    const loadSnapshot = (snapshotId: string, then?: (details: SnapshotDetails) => void) => {
        const current = ++snapshotRequest.current;

        snapshotAction
            .run(
                {},
                {
                    route: restorableSnapshot(snapshotId),
                    onSuccess: (details) => {
                        if (current !== snapshotRequest.current) {
                            return;
                        }

                        setSnapshot(details.snapshot);
                        setTargets(details.targets);
                        then?.(details);
                    },
                },
            )
            .catch(() => undefined);
    };

    /**
     * Read the target's databases and the copies it can restore from. A new
     * choice of target renames the destination after the snapshot (`prefill`),
     * unless the name was edited while it loaded. The restore waits for it.
     */
    const loadTarget = (targetId: string, snapshotId: string, prefill: boolean, keepFileId: string | null) => {
        const current = ++targetRequest.current;
        const typedName = values.schema_name;

        setTarget(null);

        targetAction
            .run(
                { snapshot_id: snapshotId },
                {
                    route: restoreTarget(targetId),
                    onSuccess: (details) => {
                        if (current !== targetRequest.current) {
                            return;
                        }

                        setTarget(details);

                        if (prefill && details.schemaName !== null) {
                            setValues((existing) =>
                                existing.schema_name === typedName ? { ...existing, schema_name: details.schemaName ?? '' } : existing,
                            );
                        }

                        const offered = details.files.map((file) => String(file.value));
                        setFileId(keepFileId !== null && offered.includes(keepFileId) ? keepFileId : defaultFile(details.files));
                    },
                },
            )
            .catch(() => undefined);
    };

    useEffect(() => {
        if (request.mode === 'snapshot') {
            loadSnapshot(request.snapshotId);
        }

        if (rerun) {
            loadSnapshot(rerun.snapshotId, () => loadTarget(rerun.targetServerId, rerun.snapshotId, false, rerun.snapshotFileId));
        }
        // Runs once per opening: the body is keyed by the request.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pickSnapshot = (picked: RestorableSnapshot) => {
        setSnapshot(picked);
        setStep('destination');

        if (request.mode === 'server') {
            setValues((existing) => ({ ...existing, target_server_id: request.targetServerId }));
            loadTarget(request.targetServerId, picked.id, true, null);
        } else {
            loadSnapshot(picked.id);
        }
    };

    const chooseTarget = (targetId: string) => {
        setValues((existing) => ({ ...existing, target_server_id: targetId }));
        setErrors({});

        if (targetId === '' || !snapshot) {
            targetRequest.current++;
            setTarget(null);

            return;
        }

        loadTarget(targetId, snapshot.id, true, fileId);
    };

    const back = () => {
        snapshotRequest.current++;
        setSnapshot(null);
        setFileId(null);
        setErrors({});

        if (request.mode === 'new') {
            // Start the pick afresh: the type filter was pinned to the previous snapshot.
            targetRequest.current++;
            setTarget(null);
            setTargets([]);
            setValues(emptyDestination());
            setPickerKey((key) => key + 1);
        }

        setStep('pick');
    };

    const submit = () => {
        if (!snapshot) {
            return;
        }

        router.visit(store(), {
            data: {
                snapshot_id: snapshot.id,
                target_server_id: values.target_server_id,
                schema_name: values.schema_name,
                snapshot_file_id: fileId,
                options: { force_database: values.force_database, owner_user: values.owner_user, parallel_restore: values.parallel_restore },
            },
            preserveScroll: true,
            preserveState: true,
            onStart: () => setProcessing(true),
            onSuccess: (page) => page.flash.toast?.type !== 'error' && onClose(),
            onError: (failed) => {
                setErrors(failed);
                surfaceValidationErrors(failed);
            },
            onFinish: () => setProcessing(false),
        });
    };

    const stepLabels = request.mode === 'snapshot' ? [] : [__('Select Snapshot'), __('Destination')];
    const targetType = request.mode === 'server' ? (lockedTarget?.type ?? null) : (target?.target.type ?? null);

    return (
        <>
            <h2 className="mb-5 flex items-center text-xl font-extrabold">
                <RestoreIcon className="h-6 w-6 text-success" />
                <span className="ml-2">{__('Restore Database Snapshot')}</span>
            </h2>

            <div className="space-y-4">
                {request.mode === 'server' && lockedTarget && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs opacity-60">{__('Restoring to:')}</span>
                        <Badge className="h-auto min-h-5 py-0.5 text-left whitespace-normal badge-primary">
                            <DatabaseTypeIcon type={lockedTarget.type} className="h-3.5 w-3.5" />
                            <span className="min-w-0 break-all">{lockedTarget.name}</span>
                        </Badge>
                    </div>
                )}

                {request.mode === 'snapshot' && snapshot && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs opacity-60">{__('Snapshot:')}</span>
                        <Badge className="h-auto min-h-5 py-0.5 text-left whitespace-normal badge-secondary">
                            <DatabaseTypeIcon type={snapshot.databaseType} className="h-3.5 w-3.5" />
                            <span className="min-w-0 break-all">
                                {snapshot.serverName} · {snapshot.databaseName}
                            </span>
                        </Badge>
                    </div>
                )}

                {stepLabels.length > 1 && (
                    <ul className="steps steps-horizontal w-full">
                        {stepLabels.map((label, index) => (
                            <li key={label} className={cn('step', (step === 'destination' || index === 0) && 'step-primary')}>
                                {label}
                            </li>
                        ))}
                    </ul>
                )}

                {step === 'pick' && (
                    <div className="space-y-4">
                        <p className="text-sm opacity-70">
                            {request.mode === 'server'
                                ? __('Select a snapshot to restore. Only snapshots from :type servers are shown.', {
                                      type: lockedTarget?.typeLabel ?? '',
                                  })
                                : __('Select a snapshot to restore.')}
                        </p>

                        <SnapshotPicker
                            key={pickerKey}
                            targetServerId={request.mode === 'server' ? request.targetServerId : undefined}
                            onTarget={setLockedTarget}
                            onSelect={pickSnapshot}
                        />

                        <div className="mt-6 flex gap-2">
                            <div className="flex-1" />
                            <Button label={__('Cancel')} className="btn-ghost" onClick={onClose} />
                        </div>
                    </div>
                )}

                {step === 'destination' && (
                    <div className="space-y-4">
                        {target && target.files.length > 1 && (
                            <Select
                                label={__('Restore from volume')}
                                options={target.files}
                                value={fileId ?? ''}
                                icon={ServerStackIcon}
                                hint={__('This snapshot is stored on several volumes; choose which copy to read from.')}
                                error={errors.snapshot_file_id}
                                onChange={(event) => setFileId(event.target.value)}
                            />
                        )}

                        <RestoreDestination
                            values={values}
                            onChange={(patch) => setValues((existing) => ({ ...existing, ...patch }))}
                            targets={request.mode === 'server' ? undefined : { options: targets, onSelect: chooseTarget }}
                            targetType={targetType}
                            databases={target?.databases ?? []}
                            preservesPrivileges={snapshot?.preservesPrivileges ?? false}
                            customFormat={snapshot?.customFormat ?? null}
                            errors={errors}
                        />

                        {snapshot && (
                            <RestoreSummary
                                source={`${snapshot.serverName} • ${snapshot.databaseName}`}
                                snapshot={snapshot.createdAt ?? ''}
                                target={`${target?.target.name ?? lockedTarget?.name ?? ''} • ${values.schema_name || '—'}`}
                                size={snapshot.size}
                            />
                        )}

                        <div className="mt-6 flex gap-2">
                            {request.mode !== 'snapshot' && <Button label={__('Back')} className="btn-ghost" onClick={back} />}
                            <div className="flex-1" />
                            <Button label={__('Cancel')} className="btn-ghost" onClick={onClose} />
                            <Button
                                label={__('Restore Database')}
                                className="btn-primary"
                                loading={processing}
                                disabled={!snapshot || (values.target_server_id !== '' && target === null)}
                                onClick={submit}
                            />
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

/**
 * The copy preselected: the first one when the snapshot is on several
 * volumes, none (the restore picks) when there is no choice.
 */
function defaultFile(files: SelectOption[]): string | null {
    return files.length > 1 ? String(files[0]?.value) : null;
}
