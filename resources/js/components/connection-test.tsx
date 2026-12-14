import { ArrowPathIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import type { FormDataType, UrlMethodPair } from '@inertiajs/core';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';

interface Result {
    success: boolean;
    message: string;
}

interface ConnectionTestProps<TPayload> {
    route: UrlMethodPair;
    /** The form's current values, read when the button is pressed. */
    payload: () => TPayload;
    label?: string;
}

/**
 * "Test Connection" and its outcome, for a config that is not saved yet.
 */
export function ConnectionTest<TPayload extends FormDataType<TPayload>>({ route, payload, label }: ConnectionTestProps<TPayload>) {
    const action = useJsonAction<TPayload, Result>(route);
    const [result, setResult] = useState<Result | null>(null);

    const run = () => {
        setResult(null);
        action
            .run(payload(), {
                onSuccess: setResult,
                onError: () => setResult({ success: false, message: __('Please fill in all required configuration fields.') }),
            })
            .catch(() => setResult({ success: false, message: __('Connection failed') }));
    };

    return (
        <>
            <div className="pt-2">
                <Button
                    className="w-full btn-outline"
                    icon={ArrowPathIcon}
                    loading={action.processing}
                    onClick={run}
                    label={label ?? __('Test Connection')}
                />
            </div>
            {result && (
                <div className="mt-2">
                    <Alert icon={result.success ? CheckCircleIcon : XCircleIcon} className={result.success ? 'alert-success' : 'alert-error'}>
                        {result.message}
                    </Alert>
                </div>
            )}
        </>
    );
}
