import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'checked'> {
    /** Left out when the setting is labelled elsewhere (give the switch an `aria-label`). */
    label?: ReactNode;
    hint?: ReactNode;
    error?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    /** The switch on the right of the label. */
    right?: boolean;
}

export function Toggle({ label, hint, error, checked, onChange, right = false, className, id, ...props }: ToggleProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div>
            <fieldset className="fieldset">
                <label htmlFor={inputId} className={cn('flex cursor-pointer items-center gap-3', right && 'justify-between', hint && '!items-start')}>
                    <input
                        {...props}
                        id={inputId}
                        type="checkbox"
                        role="switch"
                        className={cn('toggle', right && 'order-2', className)}
                        checked={checked}
                        onChange={(event) => onChange(event.target.checked)}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={
                            error ? [props['aria-describedby'], `${inputId}-error`].filter(Boolean).join(' ') : props['aria-describedby']
                        }
                    />
                    {(label || hint) && (
                        <div className={cn(right && 'order-1')}>
                            {label && <div className="text-sm font-medium">{label}</div>}
                            {hint && <div className="fieldset-label">{hint}</div>}
                        </div>
                    )}
                </label>
                {error && (
                    <div id={`${inputId}-error`} className="text-error">
                        {error}
                    </div>
                )}
            </fieldset>
        </div>
    );
}
