import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useForm } from '@inertiajs/react';

import { store as merge } from '@/actions/App/Http/Controllers/Web/Configuration/OrganizationMergeController';
import { store, update } from '@/actions/App/Http/Controllers/Web/Configuration/OrganizationController';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select, type SelectOption } from '@/components/ui/select';
import { __ } from '@/lib/i18n';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

const visit = { preserveState: true, preserveScroll: true };

/**
 * Create an organization (no `organization`) or rename one, mounted while open.
 */
export function OrganizationNameModal({ organization, onClose }: { organization?: { id: string; name: string }; onClose: () => void }) {
    const form = useForm({ name: organization?.name ?? '' });
    useClearErrorsOnChange(form);
    const save = () => form.submit(organization ? update(organization.id) : store(), { ...visit, onSuccess: onClose });

    return (
        <Modal
            open
            onClose={onClose}
            persistent={form.processing}
            title={organization ? __('Edit Organization') : __('Create Organization')}
            actions={
                <>
                    <Button label={__('Cancel')} disabled={form.processing} onClick={onClose} />
                    <Button label={organization ? __('Save') : __('Create')} className="btn-primary" loading={form.processing} onClick={save} />
                </>
            }
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    save();
                }}
            >
                <Input
                    label={__('Name')}
                    value={form.data.name}
                    error={form.errors.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                />
                <button type="submit" hidden disabled={form.processing} />
            </form>
        </Modal>
    );
}

/**
 * Move an organization's resources into another, then delete it.
 */
export function OrganizationMergeModal({
    organization,
    destinations,
    onClose,
}: {
    organization: { id: string };
    destinations: SelectOption[];
    onClose: () => void;
}) {
    const form = useForm({ destination_id: '' });

    return (
        <Modal
            open
            onClose={onClose}
            persistent={form.processing}
            title={__('Merge Organization')}
            actions={
                <>
                    <Button label={__('Cancel')} disabled={form.processing} onClick={onClose} />
                    <Button
                        label={__('Merge')}
                        className="btn-primary"
                        loading={form.processing}
                        onClick={() => form.submit(merge(organization.id), { ...visit, onSuccess: onClose })}
                    />
                </>
            }
        >
            <Alert icon={ExclamationTriangleIcon} className="mb-4 alert-warning">
                {__(
                    'All servers, volumes, agents, jobs and snapshots will be moved to the destination organization, and this organization will be deleted. This action cannot be undone.',
                )}
            </Alert>
            <Select
                label={__('Destination organization')}
                placeholder={__('Select a destination')}
                options={destinations}
                value={form.data.destination_id}
                error={form.errors.destination_id}
                onChange={(event) => form.setData('destination_id', event.target.value)}
            />
        </Modal>
    );
}
