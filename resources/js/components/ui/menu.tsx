import { Link } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';

export function Menu({ title, className, children }: { title?: ReactNode; className?: string; children: ReactNode }) {
    return (
        <ul className={cn('menu w-full', className)}>
            {title && <li className="menu-title text-inherit uppercase">{title}</li>}
            {children}
        </ul>
    );
}

export function MenuSeparator() {
    return <hr className="my-3 border-t-[length:var(--border)] border-base-content/10" />;
}

interface MenuItemProps {
    title: ReactNode;
    icon?: IconComponent;
    iconClassName?: string;
    href?: string;
    /** A page outside the Inertia app: a full page load instead of an Inertia visit. */
    external?: boolean;
    newTab?: boolean;
    active?: boolean;
    badge?: ReactNode;
    badgeClassName?: string;
    onClick?: () => void;
    /** Rendered after the link, inside the list item (a popover trigger, ...). */
    trailing?: ReactNode;
    className?: string;
}

export function MenuItem({
    title,
    icon: Icon,
    iconClassName,
    href,
    external = false,
    newTab = false,
    active = false,
    badge,
    badgeClassName,
    onClick,
    trailing,
    className,
}: MenuItemProps) {
    const classes = cn('my-0.5 px-4 py-1.5 whitespace-nowrap hover:text-inherit', active && 'current-menu-item bg-base-300', className);
    const content = (
        <>
            {Icon && (
                <span className="block py-0.5">
                    <Icon className={cn('mb-0.5 inline h-5 w-5 shrink-0', iconClassName)} aria-hidden="true" />
                </span>
            )}
            <span className="sidebar-label truncate whitespace-nowrap">
                {title}
                {badge !== undefined && badge !== null && <span className={cn('ms-1 badge badge-sm', badgeClassName)}>{badge}</span>}
            </span>
        </>
    );

    let element: ReactNode;

    if (href === undefined) {
        element = (
            <button type="button" className={classes} onClick={onClick}>
                {content}
            </button>
        );
    } else if (external || newTab) {
        element = (
            <a
                href={href}
                className={classes}
                aria-current={active ? 'page' : undefined}
                onClick={onClick}
                {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}
            >
                {content}
            </a>
        );
    } else {
        element = (
            <Link href={href} className={classes} aria-current={active ? 'page' : undefined} onClick={onClick}>
                {content}
            </Link>
        );
    }

    return (
        <li className={trailing ? 'relative' : undefined}>
            {element}
            {trailing}
        </li>
    );
}

interface MenuSubProps {
    title: ReactNode;
    icon?: IconComponent;
    /** Open on first render, as when one of its items is the current page. */
    active?: boolean;
    /** Called before toggling, so a collapsed sidebar can expand first. */
    onToggle?: () => void;
    children: ReactNode;
}

export function MenuSub({ title, icon: Icon, active = false, onToggle, children }: MenuSubProps) {
    const [open, setOpen] = useState(active);

    return (
        <li>
            <details open={open}>
                <summary
                    className={cn('my-0.5 px-4 py-1.5 text-inherit hover:text-inherit', active && 'bg-base-300')}
                    onClick={(event) => {
                        event.preventDefault();
                        onToggle?.();
                        setOpen((value) => !value);
                    }}
                >
                    {Icon && <Icon className="my-0.5 inline-flex h-5 w-5 shrink-0" aria-hidden="true" />}
                    <span className="sidebar-label truncate whitespace-nowrap">{title}</span>
                </summary>
                <ul className="sidebar-hideable">{children}</ul>
            </details>
        </li>
    );
}
