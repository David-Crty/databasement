import { useId, type ReactNode, type SelectHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

import { Field, fieldDescribedBy, type FieldProps } from './field';
import type { IconComponent } from './icon';

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

interface SelectProps extends FieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'defaultValue'> {
    options: SelectOption[];
    /** An empty first option (value ''). */
    placeholder?: string;
    icon?: IconComponent;
    /** Classes of the `select` wrapper (`select-sm`, `w-48`, ...). */
    selectClassName?: string;
    /** Buttons joined to the right of the select (`join-item`). */
    append?: ReactNode;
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
    append,
    id,
    value,
    ...props
}: SelectProps) {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    const select = (
        <label className={cn('select w-full', error && '!select-error', append !== undefined && 'join-item', selectClassName)}>
            {Icon && <Icon className="pointer-events-none -ms-1 h-4 w-4 opacity-40" aria-hidden="true" />}
            <select
                {...props}
                id={selectId}
                value={value ?? ''}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={fieldDescribedBy(selectId, { error, hint }, props['aria-describedby'])}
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
    );

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className} controlId={selectId}>
            {append !== undefined ? (
                <div className="join w-full">
                    {select}
                    {append}
                </div>
            ) : (
                select
            )}
        </Field>
    );
}
