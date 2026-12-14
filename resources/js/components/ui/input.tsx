import { XMarkIcon } from '@heroicons/react/24/outline';
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import { Field, fieldDescribedBy, fieldLabelId, type FieldProps } from './field';
import type { IconComponent } from './icon';

export interface InputProps extends FieldProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'prefix' | 'defaultValue'> {
    icon?: IconComponent;
    prefix?: ReactNode;
    suffix?: ReactNode;
    /** Shows a clear button when there is a value. */
    onClear?: () => void;
    /** Classes of the `input` wrapper (`!input-sm`, `w-48`, ...). */
    inputClassName?: string;
}

export function Input({
    label,
    hint,
    error,
    required,
    className,
    icon: Icon,
    prefix,
    suffix,
    onClear,
    inputClassName,
    id,
    value,
    ...props
}: InputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className} controlId={inputId}>
            <label className={cn('input w-full', error && '!input-error', props.disabled && 'border-dashed', inputClassName)}>
                {prefix && <span className="label">{prefix}</span>}
                {Icon && <Icon className="pointer-events-none h-4 w-4 opacity-40" aria-hidden="true" />}
                <input
                    {...props}
                    id={inputId}
                    value={value ?? ''}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={fieldDescribedBy(inputId, { error, hint }, props['aria-describedby'])}
                    aria-label={props['aria-label'] ?? (typeof label === 'string' ? label : label ? undefined : props.placeholder)}
                    aria-labelledby={
                        props['aria-labelledby'] ?? (label && typeof label !== 'string' && !props['aria-label'] ? fieldLabelId(inputId) : undefined)
                    }
                />
                {onClear && !props.disabled && value !== '' && value !== undefined && value !== null && (
                    <button type="button" className="cursor-pointer" aria-label={__('Clear search')} onClick={onClear}>
                        <XMarkIcon className="h-4 w-4 opacity-40" aria-hidden="true" />
                    </button>
                )}
                {suffix && <span className="label">{suffix}</span>}
            </label>
        </Field>
    );
}
