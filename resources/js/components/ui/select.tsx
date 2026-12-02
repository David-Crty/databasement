import { useId, type SelectHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

import { Field, type FieldProps } from './field';
import type { IconComponent } from './icon';

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

interface SelectProps extends FieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> {
    options: SelectOption[];
    /** An empty first option (value ''). */
    placeholder?: string;
    icon?: IconComponent;
    /** Classes of the `select` wrapper (`select-sm`, `w-48`, ...). */
    selectClassName?: string;
}

export function Select({
    label,
    hint,
    error,
    required,
    className,
    options,
    placeholder,
    icon: Icon,
    selectClassName,
    id,
    value,
    ...props
}: SelectProps) {
    const generatedId = useId();

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className}>
            <label className={cn('select w-full', error && '!select-error', selectClassName)}>
                {Icon && <Icon className="pointer-events-none -ms-1 h-4 w-4 opacity-40" aria-hidden="true" />}
                <select
                    {...props}
                    id={id ?? generatedId}
                    value={value ?? ''}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    aria-label={props['aria-label'] ?? (typeof label === 'string' ? label : placeholder)}
                >
                    {placeholder !== undefined && <option value="">{placeholder}</option>}
                    {options.map((option) => (
                        <option key={option.value} value={option.value} disabled={option.disabled}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
        </Field>
    );
}
