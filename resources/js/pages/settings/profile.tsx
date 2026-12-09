import { Head, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { DeleteAccount } from '@/components/settings/delete-account';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { update } from '@/routes/user-profile-information';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export type Props = Record<string, never>;

/**
 * The signed-in user's name and email (shared `auth.user`); the identity
 * provider owns an OAuth user's email.
 */
export default function Profile() {
    const user = usePage().props.auth.user;
    const isOAuth = user?.isOAuth ?? false;
    const form = useForm({ name: user?.name ?? '', email: user?.email ?? '' });
    useClearErrorsOnChange(form);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(update(), { preserveScroll: true });
    };

    return (
        <>
            <Head title={__('Profile')} />
            <Header title={__('Profile')} subtitle={__('Update your name and email address')} separator className="mb-6" />

            <Card>
                <form onSubmit={submit} className="space-y-6" noValidate>
                    <Input
                        label={__('Name')}
                        type="text"
                        required
                        autoComplete="name"
                        value={form.data.name}
                        error={form.errors.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                    />
                    <Input
                        label={__('Email')}
                        type="email"
                        required
                        autoComplete="email"
                        disabled={isOAuth}
                        hint={isOAuth ? __('Email cannot be changed for SSO/OAuth users.') : undefined}
                        value={form.data.email}
                        error={form.errors.email}
                        onChange={(event) => form.setData('email', event.target.value)}
                    />

                    <div className="flex items-center justify-end">
                        <Button type="submit" className="btn-primary" loading={form.processing} label={__('Save')} />
                    </div>
                </form>
            </Card>

            <DeleteAccount isOAuth={isOAuth} />
        </>
    );
}

Profile.layout = AppLayout;
