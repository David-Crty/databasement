import { InformationCircleIcon } from '@heroicons/react/24/outline';
import { useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/ui/header';
import { Modal } from '@/components/ui/modal';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';
import { destroy } from '@/routes/profile';

/**
 * Deleting the account asks for the password, except for an OAuth user who
 * has none.
 */
export function DeleteAccount({ isOAuth }: { isOAuth: boolean }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ password: '' });

    const close = () => {
        setOpen(false);
        form.reset();
        form.clearErrors();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(destroy(), { preserveScroll: true, onError: () => form.reset() });
    };

    return (
        <section className="mt-10 space-y-6">
            <div className="relative mb-5">
                <Header as="h2" title={__('Delete account')} subtitle={__('Delete your account and all of its resources')} size="text-lg" />
            </div>

            <Button label={__('Delete account')} className="btn-error" onClick={() => setOpen(true)} />

            <Modal open={open} onClose={close} title={__('Are you sure you want to delete your account?')} className="backdrop-blur">
                <form onSubmit={submit} className="space-y-6" noValidate>
                    <p>
                        {__('Once your account is deleted, all of its resources and data will be permanently deleted.')}{' '}
                        {!isOAuth && __('Please enter your password to confirm you would like to permanently delete your account.')}
                    </p>

                    <Alert icon={InformationCircleIcon} className="alert-info">
                        <BoldMarkup
                            html={__(
                                'Database servers, backups, snapshots, and other resources you created <strong>WILL NOT</strong> be deleted and will remain accessible to other users.',
                            )}
                        />
                    </Alert>

                    {!isOAuth && (
                        <PasswordInput
                            label={__('Password')}
                            autoComplete="current-password"
                            value={form.data.password}
                            error={form.errors.password}
                            onChange={(event) => form.setData('password', event.target.value)}
                        />
                    )}

                    <div className="flex justify-end gap-2">
                        <Button label={__('Cancel')} onClick={close} />
                        <Button type="submit" label={__('Delete account')} className="btn-error" loading={form.processing} />
                    </div>
                </form>
            </Modal>
        </section>
    );
}

/**
 * A translation carrying `<strong>` markup: the text is split on the tag
 * rather than injected, so a translation can never smuggle other HTML in.
 */
function BoldMarkup({ html }: { html: string }) {
    return <>{html.split(/<strong>(.*?)<\/strong>/).map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part))}</>;
}
