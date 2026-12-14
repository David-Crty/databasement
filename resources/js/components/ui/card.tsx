import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface CardProps {
    title?: ReactNode;
    subtitle?: ReactNode;
    menu?: ReactNode;
    actions?: ReactNode;
    separator?: boolean;
    shadow?: boolean;
    className?: string;
    bodyClassName?: string;
    children?: ReactNode;
}

export function Card({ title, subtitle, menu, actions, separator = false, shadow = false, className, bodyClassName, children }: CardProps) {
    return (
        <div className={cn('card bg-base-100 p-5', shadow && 'shadow-xs', className)}>
            {(title || subtitle) && (
                <div className="pb-5">
                    <div className="flex w-full items-center justify-between gap-3">
                        <div className="grow">
                            {title && <div className="text-xl font-bold">{title}</div>}
                            {subtitle && <div className="mt-1 text-sm text-base-content/50">{subtitle}</div>}
                        </div>
                        {menu && <div className="flex items-center gap-2">{menu}</div>}
                    </div>
                    {separator && <hr className="mt-3 border-t-[length:var(--border)] border-base-content/10" />}
                </div>
            )}

            <div className={cn('grow', bodyClassName)}>{children}</div>

            {actions && (
                <>
                    {separator && <hr className="mt-5 border-t-[length:var(--border)] border-base-content/10" />}
                    <div className="flex w-full items-end justify-end gap-3 pt-5">{actions}</div>
                </>
            )}
        </div>
    );
}
