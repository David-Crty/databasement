import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { AuthHeading } from '@/components/auth/auth-heading';
import { InputOtp } from '@/components/input-otp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { store } from '@/routes/two-factor/login';

export type Props = Record<string, never>;

/**
 * The second login step: a code from the authenticator app, or one of the
 * recovery codes.
 */
export default function TwoFactorChallenge() {
    const [useRecoveryCode, setUseRecoveryCode] = useState(false);
    const form = useForm({ code: '', recovery_code: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => (useRecoveryCode ? { recovery_code: data.recovery_code } : { code: data.code }));
        form.submit(store());
    };

    const toggle = () => {
        setUseRecoveryCode((value) => !value);
        form.reset();
        form.clearErrors();
    };

    const title = useRecoveryCode ? __('Recovery Code') : __('Authentication Code');

    return (
        <>
            <Head title={title} />
            {useRecoveryCode ? (
                <AuthHeading
                    title={title}
                    description={__('Please confirm access to your account by entering one of your emergency recovery codes.')}
                />
            ) : (
                <AuthHeading title={title} description={__('Enter the authentication code provided by your authenticator application.')} />
            )}

            <form onSubmit={submit} noValidate>
                <div className="space-y-5 text-center">
                    {useRecoveryCode ? (
                        <div className="my-5">
                            <Input
                                aria-label={title}
                                type="text"
                                required
                                autoComplete="one-time-code"
                                value={form.data.recovery_code}
                                error={form.errors.recovery_code}
                                onChange={(event) => form.setData('recovery_code', event.target.value)}
                            />
                        </div>
                    ) : (
                        <div className="my-5">
                            <InputOtp label={title} value={form.data.code} error={form.errors.code} onChange={(code) => form.setData('code', code)} />
                        </div>
                    )}

                    <Button type="submit" className="w-full btn-primary" loading={form.processing} label={__('Continue')} />
                </div>

                <div className="mt-5 space-x-0.5 text-center text-sm leading-5">
                    <span className="opacity-50">{__('or you can')}</span>{' '}
                    <button type="button" className="inline cursor-pointer font-medium underline opacity-80" onClick={toggle}>
                        {useRecoveryCode ? __('login using an authentication code') : __('login using a recovery code')}
                    </button>
                </div>
            </form>
        </>
    );
}

TwoFactorChallenge.layout = AuthLayout;
