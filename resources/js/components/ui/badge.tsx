import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'children'> {
    value?: ReactNode;
    icon?: IconComponent;
    className?: string;
    children?: ReactNode;
}

/**
 * Every badge of the app, at one size. A status or meaning takes a solid
 * colour (`badge-success`, `badge-warning`, …), neutral metadata (a type, a
 * name, a count) `badge-ghost`.
 */
export function Badge({ value, icon: Icon, className, children, ...attributes }: BadgeProps) {
    return (
        <span {...attributes} className={cn('badge gap-1 badge-sm', className)}>
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            {value ?? children}
        </span>
    );
}
