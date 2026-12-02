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

    return (
        <div>
            <fieldset className="fieldset">
                <label htmlFor={id ?? generatedId} className={cn('flex cursor-pointer items-center gap-3', hint && '!items-start')}>
                    <input
                        id={id ?? generatedId}
                        type="checkbox"
                        className={cn('checkbox', className)}
                        checked={checked}
                        onChange={(event) => onChange(event.target.checked)}
                        aria-invalid={error ? true : undefined}
                        {...props}
                    />
                    <div>
                        <div className="text-sm font-medium">{label}</div>
                        {hint && <div className="fieldset-label">{hint}</div>}
                    </div>
                </label>
                {error && <div className="text-error">{error}</div>}
            </fieldset>
        </div>
    );
}
