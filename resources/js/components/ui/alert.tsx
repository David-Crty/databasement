import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

interface AlertProps {
    title?: ReactNode;
    description?: ReactNode;
    icon?: IconComponent;
    actions?: ReactNode;
    className?: string;
    children?: ReactNode;
}

export function Alert({ title, description, icon: Icon, actions, className, children }: AlertProps) {
    return (
        <div role="alert" className={cn('alert', className)}>
            {Icon && <Icon className="inline h-5 w-5 shrink-0 self-center" aria-hidden="true" />}
            {title ? (
                <div>
                    <div className={cn(description && 'font-bold')}>{title}</div>
                    {description && <div className="text-xs">{description}</div>}
                </div>
            ) : (
                <span>{children}</span>
            )}
            {actions && <div className="flex items-center gap-3">{actions}</div>}
        </div>
    );
}
