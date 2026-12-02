import { QrCodeIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

import { CopyInput } from '@/components/copy-input';
import { InputOtp } from '@/components/input-otp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';
import { confirm } from '@/routes/two-factor';

export interface TwoFactorSetup {
    /** Rendered by Fortify from the user's secret. */
    qrCodeSvg: string;
    secretKey: string;
}

interface TwoFactorSetupModalProps {
    open: boolean;
    /** Null while it loads. */
    setup: TwoFactorSetup | null;
    failed: boolean;
    requiresConfirmation: boolean;
    /** Closed, confirmed or not: the page reloads its state. */
    onClose: () => void;
}

/**
 * Scan the QR code (or type the key), then, when Fortify requires it, prove
 * the app works by entering a code.
 */
export function TwoFactorSetupModal({ open, setup, failed, requiresConfirmation, onClose }: TwoFactorSetupModalProps) {
    const [verifying, setVerifying] = useState(false);
    const [code, setCode] = useState('');
    const confirmation = useJsonAction<{ code: string }, unknown>(confirm());

    const close = () => {
        setVerifying(false);
        setCode('');
        onClose();
    };

    const back = () => {
        setVerifying(false);
        setCode('');
    };

    const config = !requiresConfirmation
        ? {
              title: __('Two-Factor Authentication Enabled'),
              description: __('Two-factor authentication is now enabled. Scan the QR code or enter the setup key in your authenticator app.'),
              buttonText: __('Close'),
          }
        : verifying
          ? {
                title: __('Verify Authentication Code'),
                description: __('Enter the 6-digit code from your authenticator app.'),
                buttonText: __('Continue'),
            }
          : {
                title: __('Enable Two-Factor Authentication'),
                description: __('To finish enabling two-factor authentication, scan the QR code or enter the setup key in your authenticator app.'),
                buttonText: __('Continue'),
            };

    return (
        <Modal open={open} onClose={close} title={config.title} className="backdrop-blur">
            <div className="space-y-6">
                <div className="flex flex-col items-center space-y-4">
                    <div className="w-auto rounded-full border border-base-300 bg-base-100 p-0.5 shadow-sm">
                        <div className="relative overflow-hidden rounded-full border border-base-300 bg-base-200 p-2.5">
                            <QrCodeIcon className="h-6 w-6" aria-hidden="true" />
                        </div>
                    </div>
                    <p className="text-center">{config.description}</p>
                </div>

                {verifying ? (
                    <div className="space-y-6">
                        <InputOtp label={__('Authentication Code')} value={code} error={confirmation.errors.code} onChange={setCode} />

                        <div className="flex items-center space-x-3">
                            <Button className="flex-1 btn-outline" label={__('Back')} onClick={back} />
                            <Button
                                className="flex-1 btn-primary"
                                label={__('Confirm')}
                                disabled={code.length < 6}
                                loading={confirmation.processing}
                                onClick={() => confirmation.run({ code }, { onSuccess: close })}
                            />
                        </div>
                    </div>
                ) : (
                    <>
                        {failed && (
                            <Alert icon={XCircleIcon} className="alert-error">
                                {__('Failed to fetch setup data.')}
                            </Alert>
                        )}

                        <div className="flex justify-center">
                            <div className="relative aspect-square w-64 overflow-hidden rounded-lg border border-base-300">
                                {setup ? (
                                    <div className="flex h-full items-center justify-center p-4">
                                        <div
                                            className="rounded bg-white p-3"
                                            role="img"
                                            aria-label={__('Two-Factor Authentication')}
                                            dangerouslySetInnerHTML={{ __html: setup.qrCodeSvg }}
                                        />
                                    </div>
                                ) : (
                                    <div className="absolute inset-0 flex animate-pulse items-center justify-center bg-base-200">
                                        <Spinner />
                                    </div>
                                )}
                            </div>
                        </div>

                        <Button
                            className="w-full btn-primary"
                            label={config.buttonText}
                            disabled={failed}
                            onClick={() => (requiresConfirmation ? setVerifying(true) : close())}
                        />

                        <div className="space-y-4">
                            <div className="divider text-sm">{__('or, enter the code manually')}</div>
                            {setup ? (
                                <CopyInput value={setup.secretKey} />
                            ) : (
                                <div className="flex w-full items-center justify-center rounded-xl border border-base-300 bg-base-200 p-3">
                                    <Spinner className="loading-sm" />
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </Modal>
    );
}
