import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

interface EmptyStateProps {
    title: ReactNode;
    icon?: IconComponent;
    /** A line on what to do next; the title then reads as a heading. */
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}

/**
 * What a list, a card or a chart shows when it has nothing yet.
 */
export function EmptyState({ title, icon: Icon, description, action, className }: EmptyStateProps) {
    return (
        <div className={cn('flex flex-col items-center justify-center gap-3 py-8 text-center', className)}>
            {Icon && (
                <span className="inline-flex rounded-full bg-base-200 p-3">
                    <Icon className="h-6 w-6 text-base-content/50" aria-hidden="true" />
                </span>
            )}
            <div className="space-y-1">
                <div className={cn('text-sm', description ? 'font-semibold' : 'text-base-content/50')}>{title}</div>
                {description && <p className="mx-auto max-w-xs text-xs text-base-content/60">{description}</p>}
            </div>
            {action}
        </div>
    );
}
