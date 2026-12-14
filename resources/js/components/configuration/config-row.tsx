import type { ReactNode } from 'react';

interface ConfigRowProps {
    label: ReactNode;
    description?: ReactNode;
    /** The id of the control, so the label names it. */
    htmlFor?: string;
    children: ReactNode;
}

/**
 * One setting of a configuration form: its label and description on the
 * left, the control on the right (stacked on small screens).
 */
export function ConfigRow({ label, description, htmlFor, children }: ConfigRowProps) {
    return (
        <div className="grid grid-cols-1 items-start gap-4 py-4 md:grid-cols-2">
            <div>
                <label htmlFor={htmlFor} className="flex items-center gap-2 text-sm leading-tight font-semibold">
                    {label}
                </label>
                {description && <div className="mt-1 text-sm leading-relaxed text-base-content/70">{description}</div>}
            </div>
            {children}
        </div>
    );
}
