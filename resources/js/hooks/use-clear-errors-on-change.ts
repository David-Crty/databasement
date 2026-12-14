import { useEffect, useRef } from 'react';

interface FormWithErrors {
    data: object;
    errors: Partial<Record<string, string>>;
    clearErrors: (...fields: never[]) => void;
}

function valueAt(data: unknown, path: string): unknown {
    return path
        .split('.')
        .reduce<unknown>((value, key) => (value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined), data);
}

/**
 * Drop a field's validation error as soon as the user changes that field, so
 * a message from the last submit never sits under a value that fixed it.
 * Error keys are the server's dot paths (`backups.0.volume_ids`, `config.url`).
 *
 * A field counts as changed against the data the errors arrived with, so a
 * form that resets its password fields when a submit fails keeps the errors.
 */
export function useClearErrorsOnChange(form: FormWithErrors): void {
    const latest = useRef(form);
    const baseline = useRef({ errors: form.errors, data: form.data });

    useEffect(() => {
        latest.current = form;
    });

    useEffect(() => {
        const { data, errors, clearErrors } = latest.current;

        if (errors !== baseline.current.errors) {
            baseline.current = { errors, data };

            return;
        }

        const stale = Object.keys(errors).filter(
            (key) => errors[key] && JSON.stringify(valueAt(baseline.current.data, key)) !== JSON.stringify(valueAt(data, key)),
        );

        if (stale.length > 0) {
            (clearErrors as (...fields: string[]) => void)(...stale);
        }
    }, [form.data, form.errors]);
}
