import { useForm } from '@inertiajs/react';

import { store, update } from '@/actions/App/Http/Controllers/Web/Configuration/RoleController';
import { AbilityToggles, type AbilityGroup } from '@/components/ability-toggles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { __ } from '@/lib/i18n';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface RoleDraft {
    id: number | null;
    title: string;
    abilityValues: string[];
}

/**
 * Create a role (`role.id` null) or change one, mounted while open.
 */
export function RoleModal({ role, abilityGroups, onClose }: { role: RoleDraft; abilityGroups: AbilityGroup[]; onClose: () => void }) {
    const form = useForm({ title: role.id ? role.title : '', abilities: role.abilityValues });
    useClearErrorsOnChange(form);

    const save = () => form.submit(role.id ? update(role.id) : store(), { preserveState: true, preserveScroll: true, onSuccess: onClose });

    return (
        <Modal
            open
            onClose={onClose}
            title={role.id ? __('Edit role') : __('New role')}
            boxClassName="max-w-2xl"
            actions={
                <>
                    <Button label={__('Cancel')} onClick={onClose} />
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
                    placeholder={__('e.g. Backup Operator')}
                    value={form.data.title}
                    error={form.errors.title}
                    onChange={(event) => form.setData('title', event.target.value)}
                />

                <div>
                    <div className="mb-2 font-medium">{__('Abilities')}</div>
                    <AbilityToggles
                        groups={abilityGroups}
                        selected={form.data.abilities}
                        onChange={(abilities) => form.setData('abilities', abilities)}
                    />
                </div>

                <button type="submit" hidden />
            </form>
        </Modal>
    );
}
