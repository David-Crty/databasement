import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Head } from '@inertiajs/react';

import { update } from '@/actions/App/Http/Controllers/Web/User/UserController';
import type { AbilityGroup } from '@/components/ability-toggles';
import type { RoleOption } from '@/components/user/role-cards';
import { UserForm, type EditedUser, type UserFormPermissions } from '@/components/user/user-form';
import { UserStatusBadge } from '@/components/user-status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/users';

export interface Props {
    user: EditedUser;
    roles: RoleOption[];
    abilityGroups: AbilityGroup[];
    can: UserFormPermissions;
}

export default function UserEdit({ user, roles, abilityGroups, can }: Props) {
    return (
        <>
            <Head title={__('Edit User')} />
            <Header
                title={__('Edit User')}
                subtitle={__('Update user information')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={index.url()} icon={ArrowLeftIcon} className="btn-ghost" />}
            />

            <Card className="space-y-6">
                <UserForm roles={roles} abilityGroups={abilityGroups} can={can} user={user} action={update(user.id)} submitLabel={__('Save Changes')}>
                    <div className="rounded-lg bg-base-200 p-4">
                        <h4 className="mb-2 font-medium">{__('User Status')}</h4>
                        <div className="flex items-center gap-2">
                            <UserStatusBadge active={user.active} />
                            <span className="text-sm text-base-content/70">
                                {user.active ? __('Joined :date', { date: user.joinedAt ?? '' }) : __('Invitation sent, awaiting registration')}
                            </span>
                        </div>
                    </div>
                </UserForm>
            </Card>
        </>
    );
}

UserEdit.layout = AppLayout;
