import type { ReactNode } from 'react';

export interface FieldProps {
    label?: ReactNode;
    hint?: ReactNode;
    error?: string;
    required?: boolean;
    className?: string;
}

/**
 * The `aria-describedby` of a control in a `Field`: its error and hint, after
 * any description the caller gave.
 */
export function fieldDescribedBy(controlId: string, { error, hint }: Pick<FieldProps, 'error' | 'hint'>, own?: string): string | undefined {
    return [own, error && `${controlId}-error`, hint && `${controlId}-hint`].filter(Boolean).join(' ') || undefined;
}

/**
 * The id of a `Field`'s legend, which names a control whose label is not a string.
 */
export function fieldLabelId(controlId: string): string {
    return `${controlId}-label`;
}

/**
 * The fieldset around a form control: legend, required mark, error and hint,
 * as the daisyUI `fieldset` lays them out. With `controlId`, the error and
 * hint take the ids `fieldDescribedBy()` points the control at.
 */
export function Field({ label, hint, error, required, className, controlId, children }: FieldProps & { controlId?: string; children: ReactNode }) {
    return (
        <div className={className}>
            <fieldset className="fieldset py-0">
                {label && (
                    <legend id={controlId && fieldLabelId(controlId)} className="fieldset-legend mb-0.5">
                        {label}
                        {required && <span className="text-error"> *</span>}
                    </legend>
                )}
                {children}
                {error && (
                    <div id={controlId && `${controlId}-error`} className="text-error">
                        {error}
                    </div>
                )}
                {hint && (
                    <div id={controlId && `${controlId}-hint`} className="fieldset-label">
                        {hint}
                    </div>
                )}
            </fieldset>
        </div>
    );
}
