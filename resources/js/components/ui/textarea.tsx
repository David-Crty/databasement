import { useId, type TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

import { Field, fieldDescribedBy, type FieldProps } from './field';

interface TextareaProps extends FieldProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'defaultValue'> {
    textareaClassName?: string;
}

export function Textarea({ label, hint, error, required, className, textareaClassName, id, value, ...props }: TextareaProps) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;

    return (
        <Field label={label} hint={hint} error={error} required={required} className={className} controlId={textareaId}>
            <textarea
                {...props}
                id={textareaId}
                value={value ?? ''}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={fieldDescribedBy(textareaId, { error, hint }, props['aria-describedby'])}
                aria-label={props['aria-label'] ?? (typeof label === 'string' ? label : props.placeholder)}
                className={cn('textarea w-full', error && '!textarea-error', props.readOnly && 'border-dashed', textareaClassName)}
            />
        </Field>
    );
}
