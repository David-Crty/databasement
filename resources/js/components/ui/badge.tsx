import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

interface BadgeProps {
    value?: ReactNode;
    icon?: IconComponent;
    className?: string;
    children?: ReactNode;
}

export function Badge({ value, icon: Icon, className, children }: BadgeProps) {
    return (
        <div className={cn('badge', className)}>
            {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            {value ?? children}
        </div>
    );
}
