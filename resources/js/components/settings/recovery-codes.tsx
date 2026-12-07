import { ArrowPathIcon, EyeIcon, EyeSlashIcon, LockClosedIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import { recoveryCodes, regenerateRecoveryCodes } from '@/routes/two-factor';

type Empty = Record<string, never>;

/**
 * The codes are fetched from Fortify when the user asks to see them, so they
 * never sit in the page props or the browser history.
 */
export function RecoveryCodes() {
    const [visible, setVisible] = useState(false);
    const [codes, setCodes] = useState<string[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fetchCodes = useJsonAction<Empty, string[]>(recoveryCodes());
    const regenerate = useJsonAction<Empty, unknown>(regenerateRecoveryCodes());

    const load = () => {
        fetchCodes
            .run({})
            .then((result) => {
                setCodes(result);
                setError(null);
            })
            .catch(() => {
                setCodes(null);
                setError(__('Failed to load recovery codes'));
            });
    };

    const regenerateCodes = () => {
        regenerate
            .run({})
            .then(() => {
                setCodes(null);
                load();
            })
            .catch(() => setError(__('Failed to regenerate recovery codes')));
    };

    const show = () => {
        setVisible(true);

        if (codes === null) {
            load();
        }
    };

    const busy = fetchCodes.processing || regenerate.processing;

    return (
        <div className="space-y-6 rounded-xl border border-base-300 py-6 shadow-sm">
            <div className="space-y-2 px-6">
                <div className="flex items-center gap-2">
                    <LockClosedIcon className="h-4 w-4" aria-hidden="true" />
                    <h3 className="text-lg font-semibold">{__('2FA Recovery Codes')}</h3>
                </div>
                <p className="text-sm opacity-70">
                    {__('Recovery codes let you regain access if you lose your 2FA device. Store them in a secure password manager.')}
                </p>
            </div>

            <div className="px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {visible ? (
                        <Button icon={EyeSlashIcon} className="btn-primary" label={__('Hide Recovery Codes')} onClick={() => setVisible(false)} />
                    ) : (
                        <Button icon={EyeIcon} className="btn-primary" label={__('View Recovery Codes')} onClick={show} />
                    )}

                    {visible && codes && codes.length > 0 && (
                        <Button
                            icon={ArrowPathIcon}
                            className="btn-outline"
                            loading={regenerate.processing}
                            label={__('Regenerate Codes')}
                            onClick={regenerateCodes}
                        />
                    )}
                </div>

                {visible && (
                    <div className="relative overflow-hidden">
                        <div className="mt-3 space-y-3">
                            {error && (
                                <Alert icon={XCircleIcon} className="alert-error">
                                    {error}
                                </Alert>
                            )}

                            {codes === null && fetchCodes.processing && <Spinner />}

                            {codes && codes.length > 0 && (
                                <>
                                    <ul className="grid gap-1 rounded-lg bg-base-200 p-4 font-mono text-sm" aria-label={__('Recovery codes')}>
                                        {codes.map((code) => (
                                            <li key={code} className={cn('select-text', busy && 'animate-pulse opacity-50')}>
                                                {code}
                                            </li>
                                        ))}
                                    </ul>
                                    <p className="text-xs opacity-70">
                                        {__(
                                            'Each recovery code can be used once to access your account and will be removed after use. If you need more, click Regenerate Codes above.',
                                        )}
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
