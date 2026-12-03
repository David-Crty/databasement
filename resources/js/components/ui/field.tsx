import type { ReactNode } from 'react';

export interface FieldProps {
    label?: ReactNode;
    hint?: ReactNode;
    error?: string;
    required?: boolean;
    className?: string;
}

/**
 * The fieldset around a form control: legend, required mark, error and hint,
 * as the daisyUI `fieldset` lays them out.
 */
export function Field({ label, hint, error, required, className, children }: FieldProps & { children: ReactNode }) {
    return (
        <div className={className}>
            <fieldset className="fieldset py-0">
                {label && (
                    <legend className="fieldset-legend mb-0.5">
                        {label}
                        {required && <span className="text-error"> *</span>}
                    </legend>
                )}
                {children}
                {error && <div className="text-error">{error}</div>}
                {hint && <div className="fieldset-label">{hint}</div>}
            </fieldset>
        </div>
    );
}
