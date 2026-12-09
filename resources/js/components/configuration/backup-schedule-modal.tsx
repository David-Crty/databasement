import { useForm } from '@inertiajs/react';

import { store, update } from '@/actions/App/Http/Controllers/Web/Configuration/BackupScheduleController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useCronDescription } from '@/hooks/use-cron-description';
import { __ } from '@/lib/i18n';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface ScheduleDraft {
    id: string | null;
    name: string;
    expression: string;
    description: string | null;
}

/**
 * Add a schedule (`schedule.id` null) or edit one, mounted while open.
 */
export function BackupScheduleModal({ schedule, onClose }: { schedule: ScheduleDraft; onClose: () => void }) {
    const form = useForm({ name: schedule.name, expression: schedule.expression });
    useClearErrorsOnChange(form);
    const description = useCronDescription(form.data.expression, schedule.description);

    const save = () => form.submit(schedule.id ? update(schedule.id) : store(), { preserveState: true, preserveScroll: true, onSuccess: onClose });

    return (
        <Modal
            open
            onClose={onClose}
            persistent={form.processing}
            title={schedule.id ? __('Edit Schedule') : __('Add Schedule')}
            actions={
                <>
                    <Button label={__('Cancel')} disabled={form.processing} onClick={onClose} />
                    <Button label={__('Save')} className="btn-primary" loading={form.processing} onClick={save} />
                </>
            }
        >
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    save();
                }}
            >
                <Input
                    label={__('Name')}
                    placeholder={__('e.g., Every 3 Hours')}
                    required
                    value={form.data.name}
                    error={form.errors.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                />
                <div>
                    <Input
                        label={__('Cron Expression')}
                        placeholder={__('e.g., 0 */3 * * *')}
                        required
                        value={form.data.expression}
                        error={form.errors.expression}
                        onChange={(event) => form.setData('expression', event.target.value)}
                    />
                    {form.data.expression !== '' && (
                        <div className="mt-1 fieldset-label text-xs" aria-live="polite">
                            {description === null ? __('Invalid cron expression.') : description}
                        </div>
                    )}
                </div>
                <button type="submit" hidden disabled={form.processing} />
            </form>
        </Modal>
    );
}
