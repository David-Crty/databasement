import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

interface HeaderProps {
    title: ReactNode;
    subtitle?: ReactNode;
    icon?: IconComponent;
    separator?: boolean;
    /** The middle slot, usually a search input. */
    middle?: ReactNode;
    actions?: ReactNode;
    size?: string;
    as?: 'h1' | 'h2' | 'h3';
    /** The heading's id, for an element it names. */
    titleId?: string;
    className?: string;
}

export function Header({
    title,
    subtitle,
    icon: Icon,
    separator = false,
    middle,
    actions,
    size = 'text-2xl',
    as: Tag = 'h1',
    titleId,
    className,
}: HeaderProps) {
    return (
        <div className={cn('mb-10', className)}>
            <div className="flex flex-wrap items-center justify-between gap-5">
                <div>
                    <Tag id={titleId} className={cn('flex items-center font-extrabold', size)}>
                        {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
                        <span className={cn(Icon && 'ml-2')}>{title}</span>
                    </Tag>
                    {subtitle && <div className="mt-1 text-sm text-base-content/50">{subtitle}</div>}
                </div>
                {middle && (
                    <div className="order-last flex grow items-center justify-center gap-3 sm:order-none">
                        <div className="w-full lg:w-auto">{middle}</div>
                    </div>
                )}
                {actions && <div className="flex items-center gap-3">{actions}</div>}
            </div>
            {separator && <hr className="mt-3 border-t-[length:var(--border)] border-base-content/10" />}
        </div>
    );
}
