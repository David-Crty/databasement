import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { store } from '@/routes/register';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export type Props = Record<string, never>;

/**
 * Only the first user registers (as super admin); everyone else is invited.
 */
export default function Register() {
    const form = useForm({ name: '', email: '', password: '', password_confirmation: '', create_demo_backup: true });
    useClearErrorsOnChange(form);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(store(), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <>
            <Head title={__('Create an account')} />
            <AuthHeading title={__('Create an account')} description={__('Enter your details below to create your account')} />

            <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                <Input
                    label={__('Name')}
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={__('Full name')}
                    value={form.data.name}
                    error={form.errors.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                />
                <Input
                    label={__('Email address')}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="email@example.com"
                    value={form.data.email}
                    error={form.errors.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                />
                <PasswordInput
                    label={__('Password')}
                    required
                    autoComplete="new-password"
                    placeholder={__('Password')}
                    value={form.data.password}
                    error={form.errors.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                />
                <PasswordInput
                    label={__('Confirm password')}
                    required
                    autoComplete="new-password"
                    placeholder={__('Confirm password')}
                    value={form.data.password_confirmation}
                    onChange={(event) => form.setData('password_confirmation', event.target.value)}
                />
                <Checkbox
                    label={__("Add Databasement's own database as a demo backup")}
                    hint={__("Creates a local backup volume and schedules daily backups of this application's database")}
                    checked={form.data.create_demo_backup}
                    onChange={(checked) => form.setData('create_demo_backup', checked)}
                />

                <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Create account')} />
            </form>
        </>
    );
}

Register.layout = AuthLayout;
