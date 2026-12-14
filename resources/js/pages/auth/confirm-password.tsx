import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { store } from '@/routes/password/confirm';

export interface Props {
    status: string | null;
}

export default function ConfirmPassword({ status }: Props) {
    const form = useForm({ password: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(store(), { onFinish: () => form.reset('password') });
    };

    return (
        <>
            <Head title={__('Confirm password')} />
            <AuthHeading
                title={__('Confirm password')}
                description={__('This is a secure area of the application. Please confirm your password before continuing.')}
            />

            {status && (
                <Alert icon={CheckCircleIcon} className="alert-success">
                    {status}
                </Alert>
            )}

            <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                <PasswordInput
                    label={__('Password')}
                    required
                    autoComplete="current-password"
                    placeholder={__('Password')}
                    value={form.data.password}
                    error={form.errors.password}
                    onChange={(event) => form.setData('password', event.target.value)}
                />
                <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Confirm')} />
            </form>
        </>
    );
}

ConfirmPassword.layout = AuthLayout;
