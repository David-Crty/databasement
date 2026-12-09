import { EnvelopeIcon, KeyIcon, UserIcon } from '@heroicons/react/24/outline';
import { useForm } from '@inertiajs/react';
import type { UrlMethodPair } from '@inertiajs/core';
import type { FormEvent, ReactNode } from 'react';

import { AbilityToggles, type AbilityGroup } from '@/components/ability-toggles';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapse } from '@/components/ui/collapse';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';
import { surfaceValidationErrors } from '@/lib/validation-feedback';
import { index } from '@/routes/users';

import { RoleCards, type RoleOption } from './role-cards';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface EditedUser {
    id: number;
    name: string;
    email: string;
    role: string;
    abilities: string[];
    superAdmin: boolean;
    isOAuth: boolean;
    active: boolean;
    joinedAt: string | null;
}

export interface UserFormPermissions {
    /** May grant or revoke the super admin flag. */
    superAdmin: boolean;
    /** May set direct abilities (manage-users). */
    manageAbilities: boolean;
}

interface UserFormProps {
    roles: RoleOption[];
    abilityGroups: AbilityGroup[];
    can: UserFormPermissions;
    action: UrlMethodPair;
    submitLabel: string;
    user?: EditedUser;
    /** Shown between the fields and the buttons (the edit page's status). */
    children?: ReactNode;
}

/**
 * The invite and edit form: profile, super admin flag, role in the current
 * organization and direct abilities there.
 */
export function UserForm({ roles, abilityGroups, can, action, submitLabel, user, children }: UserFormProps) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? 'member',
        abilities: user?.abilities ?? [],
        super_admin: user?.superAdmin ?? false,
    });
    useClearErrorsOnChange(form);
    const isOAuth = user?.isOAuth ?? false;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(action, { onError: surfaceValidationErrors });
    };

    return (
        <form onSubmit={submit} className="space-y-6" noValidate>
            <Input
                label={__('Name')}
                placeholder={__('Full name')}
                icon={UserIcon}
                required
                value={form.data.name}
                error={form.errors.name}
                onChange={(event) => form.setData('name', event.target.value)}
            />

            <Input
                label={__('Email')}
                type="email"
                placeholder="email@example.com"
                icon={EnvelopeIcon}
                required
                disabled={isOAuth}
                hint={isOAuth ? __('Email cannot be changed for SSO/OAuth users.') : undefined}
                value={form.data.email}
                error={form.errors.email}
                onChange={(event) => form.setData('email', event.target.value)}
            />

            {can.superAdmin && (
                <Checkbox
                    label={__('Super Admin')}
                    hint={__('Super admins can access all organizations and manage global settings.')}
                    checked={form.data.super_admin}
                    onChange={(checked) => form.setData('super_admin', checked)}
                />
            )}

            <RoleCards roles={roles} value={form.data.role} onChange={(role) => form.setData('role', role)} error={form.errors.role} />

            {can.manageAbilities && (
                <Collapse
                    defaultOpen={form.data.abilities.length > 0}
                    heading={
                        <>
                            <KeyIcon className="h-4 w-4" aria-hidden="true" />
                            {__('Additional abilities')}
                        </>
                    }
                    contentClassName="space-y-3"
                >
                    <p className="text-sm text-base-content/60">{__('Granted to this user on top of their role, in this organization only.')}</p>
                    <AbilityToggles
                        groups={abilityGroups}
                        selected={form.data.abilities}
                        onChange={(abilities) => form.setData('abilities', abilities)}
                    />
                </Collapse>
            )}

            {children}

            <div className="flex justify-end gap-3">
                <Button href={index.url()} label={__('Cancel')} />
                <Button type="submit" className="btn-primary" loading={form.processing} label={submitLabel} />
            </div>
        </form>
    );
}
