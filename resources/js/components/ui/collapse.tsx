import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface CollapseProps {
    heading: ReactNode;
    /** Open on first render. */
    defaultOpen?: boolean;
    className?: string;
    contentClassName?: string;
    /** Told when the user (or `surfaceValidationErrors`) opens or closes it. */
    onToggle?: (open: boolean) => void;
    children: ReactNode;
}

/**
 * A daisyUI arrow collapse on a native `<details>`, so it opens by keyboard
 * and `surfaceValidationErrors` can open it to reveal an invalid field.
 */
export function Collapse({ heading, defaultOpen = false, className, contentClassName, onToggle, children }: CollapseProps) {
    return (
        <details
            open={defaultOpen}
            onToggle={onToggle ? (event) => onToggle(event.currentTarget.open) : undefined}
            className={cn('collapse-arrow collapse border-[length:var(--border)] border-base-content/10', className)}
        >
            <summary className="collapse-title flex items-center gap-2 font-semibold">{heading}</summary>
            <div className={cn('collapse-content', contentClassName)}>{children}</div>
        </details>
    );
}
