import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'checked'> {
    label: ReactNode;
    hint?: ReactNode;
    error?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}

export function Checkbox({ label, hint, error, checked, onChange, className, id, ...props }: CheckboxProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <div>
            <fieldset className="fieldset">
                <label htmlFor={inputId} className={cn('flex cursor-pointer items-center gap-3', hint && '!items-start')}>
                    <input
                        id={inputId}
                        type="checkbox"
                        className={cn('checkbox', className)}
                        checked={checked}
                        onChange={(event) => onChange(event.target.checked)}
                        aria-invalid={error ? true : undefined}
                        {...props}
                        aria-describedby={
                            error ? [props['aria-describedby'], `${inputId}-error`].filter(Boolean).join(' ') : props['aria-describedby']
                        }
                    />
                    <div>
                        <div className="text-sm font-medium">{label}</div>
                        {hint && <div className="fieldset-label">{hint}</div>}
                    </div>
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
