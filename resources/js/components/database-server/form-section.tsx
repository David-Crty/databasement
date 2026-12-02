import type { ReactNode } from 'react';

import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';

interface FormSectionProps {
    step?: number;
    title?: string;
    subtitle?: string;
    children: ReactNode;
}

/**
 * One numbered card of the server form (`x-form-section-header`).
 */
export function FormSection({ step, title, subtitle, children }: FormSectionProps) {
    return (
        <section aria-label={title} className="card border border-base-200 bg-base-100 shadow-sm">
            <div className="card-body p-3 sm:p-8">
                {title && (
                    <div className={cn('flex gap-3', subtitle ? 'mb-6 items-start' : 'mb-4 items-center')}>
                        {step !== undefined && <span className="badge badge-lg font-bold badge-primary">{step}</span>}
                        <div>
                            <h3 className="card-title text-lg leading-snug">{title}</h3>
                            {subtitle && <p className="mt-0.5 text-xs text-base-content/60">{subtitle}</p>}
                        </div>
                    </div>
                )}
                {children}
            </div>
        </section>
    );
}

/**
 * The small icon and title opening a group of fields inside a card.
 */
export function SubgroupHeading({ icon: Icon, children }: { icon: IconComponent; children: ReactNode }) {
    return (
        <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-base-200 text-base-content/70">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-base-content/80">{children}</span>
        </div>
    );
}

/**
 * The first error of a field or of any of its items (`volume_ids.0`).
 */
export function fieldError(errors: Partial<Record<string, string>>, field: string): string | undefined {
    if (errors[field]) {
        return errors[field];
    }

    const key = Object.keys(errors).find((name) => name.startsWith(`${field}.`));

    return key ? errors[key] : undefined;
}
