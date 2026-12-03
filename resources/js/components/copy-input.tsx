import { CheckIcon } from '@heroicons/react/24/solid';
import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';

import { Field } from '@/components/ui/field';
import { useCopy } from '@/hooks/use-copy';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

interface CopyInputProps {
    value: string;
    label?: string;
    monospace?: boolean;
    /** A textarea for a value on several lines (install commands, keys). */
    multiline?: boolean;
    rows?: number;
}

/**
 * A read-only value with a copy button inside it, which confirms in place for
 * two seconds: tokens, invitation links, install commands.
 */
export function CopyInput({ value, label, monospace = true, multiline = false, rows = 4 }: CopyInputProps) {
    const [copied, copyValue] = useCopy();
    const fieldClasses = cn('w-full border-dashed pe-24', monospace && 'font-mono text-xs');

    return (
        <Field label={label}>
            <div className="relative">
                {multiline ? (
                    <textarea readOnly rows={rows} value={value} aria-label={label} className={cn('textarea', fieldClasses)} />
                ) : (
                    <input readOnly value={value} aria-label={label} className={cn('input', fieldClasses)} />
                )}
                <button
                    type="button"
                    className={cn('btn absolute end-2 z-10 btn-primary btn-xs', multiline ? 'top-2' : 'top-1/2 -translate-y-1/2')}
                    onClick={() => copyValue(value)}
                >
                    {copied ? <CheckIcon className="h-4 w-4" aria-hidden="true" /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />}
                    {copied ? __('Copied') : __('Copy')}
                </button>
            </div>
        </Field>
    );
}
