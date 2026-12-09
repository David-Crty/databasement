import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { update } from '@/routes/invitation';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface Props {
    token: string;
    user: { name: string; email: string };
}

export default function AcceptInvitation({ token, user }: Props) {
    const form = useForm({ password: '', password_confirmation: '' });
    useClearErrorsOnChange(form);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(update(token), { onError: () => form.reset() });
    };

    return (
        <>
            <Head title={__('Complete your registration')} />
            <AuthHeading
                title={__('Complete your registration')}
                description={__('Welcome, :name! Set your password to complete your account setup.', { name: user.name })}
            />

            <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                <Input label={__('Email address')} type="email" value={user.email} readOnly disabled />
                <PasswordInput
                    label={__('Password')}
                    required
                    autoComplete="new-password"
                    placeholder={__('Choose a strong password')}
                    value={form.data.password}
                    error={form.errors.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                />
                <PasswordInput
                    label={__('Confirm password')}
                    required
                    autoComplete="new-password"
                    placeholder={__('Confirm your password')}
                    value={form.data.password_confirmation}
                    onChange={(event) => form.setData('password_confirmation', event.target.value)}
                />
                <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Complete registration')} />
            </form>
        </>
    );
}

AcceptInvitation.layout = AuthLayout;
