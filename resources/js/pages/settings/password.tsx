import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import { PasswordInput } from '@/components/ui/password-input';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { update } from '@/routes/user-password';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export type Props = Record<string, never>;

export default function Password() {
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });
    useClearErrorsOnChange(form);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        // Passwords are never kept in the form, whatever the outcome.
        form.submit(update(), { preserveScroll: true, onFinish: () => form.reset() });
    };

    return (
        <>
            <Head title={__('Password')} />
            <Header
                title={__('Password')}
                subtitle={__('Ensure your account is using a long, random password to stay secure')}
                separator
                className="mb-6"
            />

            <Card>
                <form onSubmit={submit} className="space-y-6" noValidate>
                    <PasswordInput
                        label={__('Current password')}
                        required
                        autoComplete="current-password"
                        value={form.data.current_password}
                        error={form.errors.current_password}
                        onChange={(event) => form.setData('current_password', event.target.value)}
                    />
                    <PasswordInput
                        label={__('New password')}
                        required
                        autoComplete="new-password"
                        value={form.data.password}
                        error={form.errors.password}
                        onChange={(event) => form.setData('password', event.target.value)}
                    />
                    <PasswordInput
                        label={__('Confirm password')}
                        required
                        autoComplete="new-password"
                        value={form.data.password_confirmation}
                        onChange={(event) => form.setData('password_confirmation', event.target.value)}
                    />

                    <div className="flex items-center justify-end">
                        <Button type="submit" className="btn-primary" loading={form.processing} label={__('Save')} />
                    </div>
                </form>
            </Card>
        </>
    );
}

Password.layout = AppLayout;
