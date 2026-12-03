import { CheckCircleIcon, ExclamationCircleIcon, ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { OAuthButtons, type OAuthProvider } from '@/components/auth/oauth-buttons';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { store } from '@/routes/login';
import { request as forgotPassword } from '@/routes/password';

export interface Props {
    oauthOnly: boolean;
    providers: OAuthProvider[];
    canResetPassword: boolean;
    /** Pre-filled in demo mode. */
    demoCredentials: { email: string; password: string } | null;
    status: string | null;
    error: string | null;
}

export default function Login({ oauthOnly, providers, canResetPassword, demoCredentials, status, error }: Props) {
    const { props } = usePage();
    const form = useForm({ email: demoCredentials?.email ?? '', password: demoCredentials?.password ?? '', remember: false });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(store(), { onFinish: () => form.reset('password') });
    };

    return (
        <>
            <Head title={__('Log in')} />
            <AuthHeading
                title={__('Log in to your account')}
                description={oauthOnly ? __('Sign in with your identity provider to continue') : __('Enter your email and password below to log in')}
            />

            {props.app.demoMode && !oauthOnly && (
                <Alert icon={InformationCircleIcon} className="alert-info">
                    {__('Demo mode: credentials are pre-filled. Just click Log in!')}
                </Alert>
            )}

            {status && (
                <Alert icon={CheckCircleIcon} className="alert-success">
                    {status}
                </Alert>
            )}

            {error && (
                <Alert icon={ExclamationCircleIcon} className="alert-error">
                    {error}
                </Alert>
            )}

            {form.errors.email && (
                <Alert icon={ExclamationCircleIcon} className="alert-error">
                    {form.errors.email}
                </Alert>
            )}

            {!oauthOnly && (
                <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                    <Input
                        label={__('Email address')}
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="email@example.com"
                        value={form.data.email}
                        onChange={(event) => form.setData('email', event.target.value)}
                    />

                    <div className="relative">
                        <PasswordInput
                            label={__('Password')}
                            required
                            autoComplete="current-password"
                            placeholder={__('Password')}
                            value={form.data.password}
                            error={form.errors.password}
                            onChange={(event) => form.setData('password', event.target.value)}
                        />

                        {canResetPassword && (
                            <Link href={forgotPassword.url()} className="absolute end-0 top-0 link text-sm link-hover">
                                {__('Forgot your password?')}
                            </Link>
                        )}
                    </div>

                    <Checkbox label={__('Remember me')} checked={form.data.remember} onChange={(checked) => form.setData('remember', checked)} />

                    <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Log in')} />
                </form>
            )}

            {providers.length > 0 && (
                <>
                    {!oauthOnly && <div className="divider">{__('or continue with')}</div>}
                    <OAuthButtons providers={providers} />
                </>
            )}

            {providers.length === 0 && oauthOnly && (
                <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                    {__('OAuth-only mode is enabled but no OAuth providers are configured. Please contact your administrator.')}
                </Alert>
            )}
        </>
    );
}

Login.layout = AuthLayout;
