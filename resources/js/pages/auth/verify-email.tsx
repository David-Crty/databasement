import { Head, router, useForm } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { __ } from '@/lib/i18n';
import { logout } from '@/routes';

export interface Props {
    status: string | null;
    /** From the server: Wayfinder knows the route only while Fortify's email verification is on. */
    resendUrl: string;
}

/**
 * Shown only if Fortify's email verification feature is turned on.
 */
export default function VerifyEmail({ status, resendUrl }: Props) {
    const form = useForm({});

    return (
        <>
            <Head title={__('Resend verification email')} />
            <div className="mt-4 flex flex-col gap-6">
                <p className="text-center">{__('Please verify your email address by clicking on the link we just emailed to you.')}</p>

                {status === 'verification-link-sent' && (
                    <p className="text-center font-medium text-success">
                        {__('A new verification link has been sent to the email address you provided during registration.')}
                    </p>
                )}

                <div className="flex flex-col items-center justify-between space-y-3">
                    <Button
                        className="w-full btn-primary"
                        loading={form.processing}
                        label={__('Resend verification email')}
                        onClick={() => form.post(resendUrl)}
                    />
                    <Button className="btn-ghost text-sm" label={__('Log out')} onClick={() => router.post(logout.url())} />
                </div>
            </div>
        </>
    );
}

VerifyEmail.layout = AuthLayout;
