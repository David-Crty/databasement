import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { update } from '@/routes/password';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface Props {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: Props) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });
    useClearErrorsOnChange(form);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(update(), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <>
            <Head title={__('Reset password')} />
            <AuthHeading title={__('Reset password')} description={__('Please enter your new password below')} />

            <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                <Input
                    label={__('Email')}
                    type="email"
                    required
                    autoComplete="email"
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
                <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Reset password')} />
            </form>
        </>
    );
}

ResetPassword.layout = AuthLayout;
