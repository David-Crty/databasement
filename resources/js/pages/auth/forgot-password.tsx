import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { login } from '@/routes';
import { email } from '@/routes/password';

export interface Props {
    status: string | null;
}

export default function ForgotPassword({ status }: Props) {
    const form = useForm({ email: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(email());
    };

    return (
        <>
            <Head title={__('Forgot password')} />
            <AuthHeading title={__('Forgot password')} description={__('Enter your email to receive a password reset link')} />

            {status && (
                <Alert icon={CheckCircleIcon} className="alert-success">
                    {status}
                </Alert>
            )}

            <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                <Input
                    label={__('Email address')}
                    type="email"
                    required
                    placeholder="email@example.com"
                    value={form.data.email}
                    error={form.errors.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                />
                <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Email password reset link')} />
            </form>

            <div className="space-x-1 text-center text-sm rtl:space-x-reverse">
                <span>{__('Or, return to')}</span>
                <Link href={login.url()} className="link link-primary">
                    {__('Log in')}
                </Link>
            </div>
        </>
    );
}

ForgotPassword.layout = AuthLayout;
