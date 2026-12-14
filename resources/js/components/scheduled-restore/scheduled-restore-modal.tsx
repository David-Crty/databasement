import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { show as restoreTarget } from '@/actions/App/Http/Controllers/Web/Restore/RestoreTargetController';
import { store, update } from '@/actions/App/Http/Controllers/Web/ScheduledRestore/ScheduledRestoreController';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import { RestoreDestination, type DestinationValues } from '@/components/restore/restore-destination';
import { ScheduledRestoreIcon } from '@/components/restore/restore-icons';
import { RestoreSummary } from '@/components/restore/restore-summary';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select, type SelectOption } from '@/components/ui/select';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/** A scheduled restore as the form edits it, in the field names the endpoints take. */
export interface ScheduledRestoreValues {
    name: string;
    source_server_id: string;
    source_database_name: string;
    target_server_id: string;
    schema_name: string;
    backup_schedule_id: string;
    enabled: boolean;
    options: { force_database: boolean; owner_user: string; parallel_restore: boolean };
}

/** What the form offers (ScheduledRestoreFormOptions). */
export interface ScheduledRestoreFormOptions {
    schedules: SelectOption[];
    sources: (SelectOption & { databases: string[]; targetIds: string[] })[];
    targets: SelectOption[];
}

/** The form opens empty (`new`) or on a scheduled restore. */
export type ScheduledRestoreEditing = { id: null } | { id: string; values: ScheduledRestoreValues };

const blank = (): ScheduledRestoreValues => ({
    name: '',
    source_server_id: '',
    source_database_name: '',
    target_server_id: '',
    schema_name: '',
    backup_schedule_id: '',
    enabled: true,
    options: { force_database: false, owner_user: '', parallel_restore: false },
});

/** The step holding each field, to show a field the server rejected. */
const STEP_OF: Record<string, number> = { name: 1, backup_schedule_id: 1, enabled: 1, source_server_id: 2, source_database_name: 2 };

/**
 * Create or edit a scheduled restore in three steps: schedule, source, target.
 * The whole form is validated on save, which goes back to the first step
 * with an error.
 */
export function ScheduledRestoreModal({
    editing,
    options,
    onClose,
}: {
    editing: ScheduledRestoreEditing | null;
    options: ScheduledRestoreFormOptions;
    onClose: () => void;
}) {
    return (
        <Modal
            open={editing !== null}
            onClose={onClose}
            label={editing?.id ? __('Edit Scheduled Restore') : __('New Scheduled Restore')}
            boxClassName="max-w-2xl w-11/12"
        >
            {editing && <FormBody key={editing.id ?? 'new'} editing={editing} options={options} onClose={onClose} />}
        </Modal>
    );
}

function FormBody({ editing, options, onClose }: { editing: ScheduledRestoreEditing; options: ScheduledRestoreFormOptions; onClose: () => void }) {
    const [values, setValues] = useState<ScheduledRestoreValues>(editing.id ? editing.values : blank());
    const [step, setStep] = useState(1);
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [processing, setProcessing] = useState(false);
    const [loadedTarget, setTarget] = useState<{ id: string; type: DatabaseTypeValue; name: string; databases: string[] } | null>(null);
    const targetAction = useJsonAction<Record<string, never>, { target: { type: DatabaseTypeValue; name: string }; databases: string[] }>(
        restoreTarget(''),
    );
    const latest = useRef(0);

    const source = options.sources.find((option) => String(option.value) === values.source_server_id);
    const schedule = options.schedules.find((option) => String(option.value) === values.backup_schedule_id);
    const databaseOptions = (source?.databases ?? []).map((name) => ({ value: name, label: name }));
    const targetOptions = options.targets.filter((option) => source?.targetIds.includes(String(option.value)));
    const target = loadedTarget !== null && loadedTarget.id === values.target_server_id ? loadedTarget : null;

    const loadTarget = (targetId: string) => {
        const request = ++latest.current;

        targetAction
            .run(
                {},
                {
                    route: restoreTarget(targetId),
                    onSuccess: (details) =>
                        request === latest.current && setTarget({ id: targetId, ...details.target, databases: details.databases }),
                },
            )
            .catch(() => undefined);
    };

    useEffect(() => {
        if (editing.id) {
            loadTarget(editing.values.target_server_id);
        }
        // Once, for the target an edited scheduled restore already has.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const set = (patch: Partial<ScheduledRestoreValues>) => setValues((current) => ({ ...current, ...patch }));

    /** A new source keeps the target only when it can be restored onto it. */
    const chooseSource = (sourceId: string) => {
        const offered = options.sources.find((option) => String(option.value) === sourceId)?.targetIds ?? [];

        set({
            source_server_id: sourceId,
            source_database_name: '',
            ...(offered.includes(values.target_server_id) ? {} : { target_server_id: '' }),
        });
    };
    const destination: DestinationValues = {
        target_server_id: values.target_server_id,
        schema_name: values.schema_name,
        force_database: values.options.force_database,
        owner_user: values.options.owner_user,
        parallel_restore: values.options.parallel_restore,
    };

    const save = () => {
        router.visit(editing.id ? update(editing.id) : store(), {
            data: { ...values },
            preserveScroll: true,
            preserveState: true,
            onStart: () => setProcessing(true),
            onSuccess: () => onClose(),
            onError: (failed) => {
                setErrors(failed);
                setStep(Math.min(...Object.keys(failed).map((field) => STEP_OF[field] ?? 3)));
            },
            onFinish: () => setProcessing(false),
        });
    };

    const [before, after] = __('Choose the source server. On each run, the :snapshot from this server is selected automatically.').split(':snapshot');

    return (
        <>
            <h2 className="mb-5 flex items-center text-xl font-extrabold">
                <ScheduledRestoreIcon className="h-6 w-6 text-success" />
                <span className="ml-2">{editing.id ? __('Edit Scheduled Restore') : __('New Scheduled Restore')}</span>
            </h2>

            <div className="space-y-5">
                <ul className="steps steps-horizontal w-full">
                    {[__('Schedule'), __('Source'), __('Target')].map((label, index) => (
                        <li key={label} className={cn('step', step >= index + 1 && 'step-primary')}>
                            {label}
                        </li>
                    ))}
                </ul>

                {step === 1 && (
                    <div className="space-y-4">
                        <p className="text-sm opacity-70">{__('Name this scheduled restore and pick how often it should run.')}</p>
                        <Input
                            label={__('Name')}
                            placeholder={__('Refresh staging nightly')}
                            value={values.name}
                            error={errors.name}
                            onChange={(event) => set({ name: event.target.value })}
                        />
                        <Select
                            label={__('Schedule')}
                            placeholder={__('Select a schedule')}
                            options={options.schedules}
                            value={values.backup_schedule_id}
                            error={errors.backup_schedule_id}
                            hint={__('Manage schedules in Configuration → Backup.')}
                            onChange={(event) => set({ backup_schedule_id: event.target.value })}
                        />
                        <Checkbox label={__('Enabled')} checked={values.enabled} onChange={(enabled) => set({ enabled })} />
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <p className="text-sm opacity-70">
                            {before}
                            <strong>{__('latest completed snapshot')}</strong>
                            {after}
                        </p>
                        <Select
                            label={__('Source Server')}
                            placeholder={__('Select a source server')}
                            options={options.sources}
                            value={values.source_server_id}
                            error={errors.source_server_id}
                            onChange={(event) => chooseSource(event.target.value)}
                        />
                        <Select
                            label={__('Source database')}
                            placeholder={__('Select a database')}
                            options={databaseOptions}
                            value={values.source_database_name}
                            error={errors.source_database_name}
                            disabled={databaseOptions.length === 0}
                            hint={databaseOptions.length === 0 ? __('No completed snapshots are available for this server yet.') : undefined}
                            onChange={(event) => set({ source_database_name: event.target.value })}
                        />
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4">
                        <p className="text-sm opacity-70">{__('Choose where the snapshot will be restored on each run.')}</p>
                        <RestoreDestination
                            values={destination}
                            onChange={(patch) =>
                                set({
                                    schema_name: patch.schema_name ?? values.schema_name,
                                    options: {
                                        force_database: patch.force_database ?? values.options.force_database,
                                        owner_user: patch.owner_user ?? values.options.owner_user,
                                        parallel_restore: patch.parallel_restore ?? values.options.parallel_restore,
                                    },
                                })
                            }
                            targets={{
                                options: targetOptions,
                                onSelect: (id) => {
                                    set({ target_server_id: id });

                                    if (id === '') {
                                        latest.current++;
                                        setTarget(null);
                                    } else {
                                        loadTarget(id);
                                    }
                                },
                            }}
                            targetType={target?.type ?? null}
                            databases={target?.databases ?? []}
                            errors={errors}
                        />
                        <RestoreSummary
                            source={`${source?.label ?? '—'} • ${values.source_database_name}`}
                            snapshot={__('Latest completed at run time')}
                            target={`${target?.name ?? '—'} • ${values.schema_name || '—'}`}
                            schedule={schedule?.label}
                        />
                    </div>
                )}
            </div>

            <div className="modal-action">
                <div className="flex w-full items-center justify-between gap-2">
                    <div>
                        {step > 1 && <Button label={__('Back')} icon={ArrowLeftIcon} onClick={() => setStep(step - 1)} className="btn-ghost" />}
                    </div>
                    <div className="flex items-center gap-2">
                        <Button label={__('Cancel')} onClick={onClose} className="btn-ghost" />
                        {step < 3 ? (
                            <Button label={__('Next')} iconRight={ArrowRightIcon} onClick={() => setStep(step + 1)} className="btn-primary" />
                        ) : (
                            <Button
                                label={editing.id ? __('Save Changes') : __('Create scheduled restore')}
                                icon={CheckIcon}
                                loading={processing}
                                onClick={save}
                                className="btn-primary"
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
