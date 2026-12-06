import { ArrowLeftIcon, EnvelopeIcon, UserIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { store } from '@/actions/App/Http/Controllers/Web/User/UserController';
import { store as addMember } from '@/actions/App/Http/Controllers/Web/User/UserMembershipController';
import type { AbilityGroup } from '@/components/ability-toggles';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { RoleCards, type RoleOption } from '@/components/user/role-cards';
import { UserForm, type UserFormPermissions } from '@/components/user/user-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import { Select, type SelectOption } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/users';

export interface Props {
    roles: RoleOption[];
    abilityGroups: AbilityGroup[];
    /** Users outside the organization, offered when it is not the only one. */
    availableUsers: SelectOption[];
    can: UserFormPermissions & { addExisting: boolean };
}

export default function UserCreate({ roles, abilityGroups, availableUsers, can }: Props) {
    const [mode, setMode] = useState<'invite' | 'existing'>('invite');

    return (
        <>
            <Head title={__('Add User')} />
            <Header
                title={__('Add User')}
                subtitle={__('Invite a new user or add an existing one to this organization')}
                separator
                className="mb-6"
                actions={<Button label={__('Cancel')} href={index.url()} icon={ArrowLeftIcon} className="btn-ghost" />}
            />

            <Card bodyClassName="space-y-6">
                {can.addExisting && (
                    <RadioCardGroup className="grid-cols-1 sm:grid-cols-2">
                        <RadioCard
                            name="mode"
                            value="invite"
                            icon={EnvelopeIcon}
                            label={__('Invite new user')}
                            hint={__('Create a new account and send an invitation link')}
                            horizontal
                            checked={mode === 'invite'}
                            onChange={() => setMode('invite')}
                        />
                        <RadioCard
                            name="mode"
                            value="existing"
                            icon={UserPlusIcon}
                            label={__('Add existing user')}
                            hint={__('Add a user who already has an account to this organization')}
                            horizontal
                            checked={mode === 'existing'}
                            onChange={() => setMode('existing')}
                        />
                    </RadioCardGroup>
                )}

                {mode === 'invite' ? (
                    <UserForm roles={roles} abilityGroups={abilityGroups} can={can} action={store()} submitLabel={__('Invite User')} />
                ) : (
                    <AddExistingForm roles={roles} users={availableUsers} />
                )}
            </Card>
        </>
    );
}

UserCreate.layout = AppLayout;

function AddExistingForm({ roles, users }: { roles: RoleOption[]; users: SelectOption[] }) {
    const form = useForm({ user_id: '', role: 'member' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(addMember());
    };

    return (
        <form onSubmit={submit} className="space-y-6" noValidate>
            <Select
                label={__('User')}
                options={users}
                placeholder={__('Select a user')}
                icon={UserIcon}
                required
                value={form.data.user_id}
                error={form.errors.user_id}
                onChange={(event) => form.setData('user_id', event.target.value)}
            />

            <RoleCards roles={roles} value={form.data.role} onChange={(role) => form.setData('role', role)} error={form.errors.role} />

            <div className="flex justify-end gap-3">
                <Button href={index.url()} label={__('Cancel')} />
                <Button type="submit" className="btn-primary" loading={form.processing} label={__('Add to Organization')} />
            </div>
        </form>
    );
}
