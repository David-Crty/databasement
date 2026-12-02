import { CheckIcon } from '@heroicons/react/24/solid';
import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import copy from 'copy-to-clipboard';
import { useEffect, useState } from 'react';

import { Field } from '@/components/ui/field';
import { showToast } from '@/components/ui/toaster';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

interface CopyInputProps {
    value: string;
    label?: string;
    monospace?: boolean;
    /** A textarea (install commands, keys) instead of a one-line input. */
    multiline?: boolean;
    rows?: number;
    /** Also confirm with this toast. */
    copiedToast?: string;
}

/**
 * A read-only value with a copy button that confirms for two seconds: tokens,
 * invitation links, install commands.
 */
export function CopyInput({ value, label, monospace = true, multiline = false, rows = 4, copiedToast }: CopyInputProps) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) {
            return;
        }

        const timer = window.setTimeout(() => setCopied(false), 2000);

        return () => window.clearTimeout(timer);
    }, [copied]);

    const button = (
        <button
            type="button"
            className={cn('btn btn-primary', multiline ? 'absolute top-2 right-2 z-10 btn-xs' : 'join-item')}
            onClick={() => {
                copy(value);
                setCopied(true);

                if (copiedToast) {
                    showToast({ type: 'success', message: copiedToast, description: null });
                }
            }}
        >
            <span className="flex items-center gap-1.5">
                {copied ? <CheckIcon className="h-4 w-4" aria-hidden="true" /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />}
                {copied ? __('Copied') : __('Copy')}
            </span>
        </button>
    );

    if (multiline) {
        return (
            <div>
                {label && <span className="mb-1 fieldset-label block text-sm">{label}</span>}
                <div className="relative">
                    <textarea
                        readOnly
                        rows={rows}
                        value={value}
                        aria-label={label}
                        className={cn('textarea w-full border-dashed pr-24', monospace && 'font-mono text-xs')}
                    />
                    {button}
                </div>
            </div>
        );
    }

    return (
        <Field label={label}>
            <div className="join w-full">
                <input
                    readOnly
                    value={value}
                    aria-label={label}
                    className={cn('input join-item w-full border-dashed', monospace && 'font-mono text-xs')}
                />
                {button}
            </div>
        </Field>
    );
}
