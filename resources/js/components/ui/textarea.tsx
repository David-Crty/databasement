import { useId, type TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

import { Field, type FieldProps } from './field';

interface TextareaProps extends FieldProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {
    textareaClassName?: string;
}

export function Textarea({ label, hint, error, required, className, textareaClassName, id, value, ...props }: TextareaProps) {
    const generatedId = useId();

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className}>
            <textarea
                {...props}
                id={id ?? generatedId}
                value={value ?? ''}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-label={props['aria-label'] ?? (typeof label === 'string' ? label : props.placeholder)}
                className={cn('textarea w-full', error && '!textarea-error', props.readOnly && 'border-dashed', textareaClassName)}
            />
        </Field>
    );
}
