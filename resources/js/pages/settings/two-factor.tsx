import { ShieldCheckIcon, ShieldExclamationIcon } from '@heroicons/react/24/outline';
import { Head, router, useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

import { RecoveryCodes } from '@/components/settings/recovery-codes';
import { TwoFactorSetupModal, type TwoFactorSetup } from '@/components/settings/two-factor-setup-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import { useJsonAction } from '@/hooks/use-json-action';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { disable, enable, qrCode, secretKey } from '@/routes/two-factor';
import { Badge } from '@/components/ui/badge';

export interface Props {
    twoFactorEnabled: boolean;
    /** The app code must be confirmed before two-factor protects the account. */
    requiresConfirmation: boolean;
}

type Empty = Record<string, never>;

/**
 * The setup key and QR code come from Fortify's JSON endpoints into local
 * state, so they are never part of the page props or the browser history.
 */
export default function TwoFactor({ twoFactorEnabled, requiresConfirmation }: Props) {
    const [setupOpen, setSetupOpen] = useState(false);
    const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
    const [setupFailed, setSetupFailed] = useState(false);
    const enabling = useJsonAction<Empty, unknown>(enable());
    const fetchQrCode = useJsonAction<Empty, { svg: string }>(qrCode());
    const fetchSecretKey = useJsonAction<Empty, { secretKey: string }>(secretKey());
    const disabling = useForm({});
    const attempt = useRef(0);

    const startSetup = () => {
        const current = ++attempt.current;
        const isCurrent = () => attempt.current === current;

        setSetup(null);
        setSetupFailed(false);
        setSetupOpen(true);
        enabling
            .run({})
            .then(() => Promise.all([fetchQrCode.run({}), fetchSecretKey.run({})]))
            .then(([qr, key]) => isCurrent() && setSetup({ qrCodeSvg: qr.svg, secretKey: key.secretKey }))
            .catch(() => isCurrent() && setSetupFailed(true));
    };

    const closeSetup = () => {
        attempt.current++;
        setSetupOpen(false);
        setSetup(null);
        setSetupFailed(false);
        router.reload();
    };

    return (
        <>
            <Head title={__('Two-Factor Authentication')} />
            <Header
                title={__('Two Factor Authentication')}
                subtitle={__('Manage your two-factor authentication settings')}
                separator
                className="mb-6"
            />

            <Card>
                <div className="mx-auto flex w-full flex-col space-y-6 text-sm">
                    {twoFactorEnabled ? (
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Badge value={__('Enabled')} className="badge-success" />
                            </div>

                            <p>
                                {__(
                                    'With two-factor authentication enabled, you will be prompted for a secure, random pin during login, which you can retrieve from the TOTP-supported application on your phone.',
                                )}
                            </p>

                            <RecoveryCodes />

                            <div className="flex justify-start">
                                <Button
                                    className="btn-error"
                                    icon={ShieldExclamationIcon}
                                    loading={disabling.processing}
                                    label={__('Disable 2FA')}
                                    onClick={() => disabling.submit(disable(), { preserveScroll: true })}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Badge value={__('Disabled')} className="badge-error" />
                            </div>

                            <p className="opacity-70">
                                {__(
                                    'When you enable two-factor authentication, you will be prompted for a secure pin during login. This pin can be retrieved from a TOTP-supported application on your phone.',
                                )}
                            </p>

                            <div>
                                <Button
                                    className="btn-primary"
                                    icon={ShieldCheckIcon}
                                    loading={enabling.processing}
                                    label={__('Enable 2FA')}
                                    onClick={startSetup}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </Card>

            <TwoFactorSetupModal
                open={setupOpen}
                setup={setup}
                failed={setupFailed}
                requiresConfirmation={requiresConfirmation}
                onClose={closeSetup}
            />
        </>
    );
}

TwoFactor.layout = AppLayout;
