import { Link } from '@inertiajs/react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';

import { cn } from '@/lib/cn';

import type { IconComponent } from './icon';
import { Spinner } from './spinner';
import { Tooltip } from './tooltip';

interface CommonProps {
    label?: ReactNode;
    icon?: IconComponent;
    iconRight?: IconComponent;
    /** Shows a spinner in place of the icon and disables the button. */
    loading?: boolean;
    /** Hides the label below the `lg` breakpoint. */
    responsive?: boolean;
    /** A short text shown on hover or keyboard focus; an icon-only button also takes it as its name. */
    tooltip?: string;
    className?: string;
    children?: ReactNode;
}

type AsButton = CommonProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined };

type AsLink = CommonProps & {
    href: string;
    /** A page outside the Inertia app (file download, API docs, other site). */
    external?: boolean;
    /** Open in a new tab. */
    newTab?: boolean;
    'aria-label'?: string;
};

export type ButtonProps = AsButton | AsLink;

export function Button(props: ButtonProps) {
    return (
        <Tooltip tip={props.tooltip}>
            <ButtonElement {...props} />
        </Tooltip>
    );
}

function ButtonElement(props: ButtonProps) {
    const { label, icon: Icon, iconRight: IconRight, loading = false, responsive = false, className, children } = props;

    const classes = cn('btn', className);
    const content = (
        <>
            {loading && !IconRight && <Spinner className="h-5 w-5" />}
            {Icon && !loading && <Icon className="inline h-5 w-5 shrink-0" aria-hidden="true" />}
            {label !== undefined ? <span className={cn(responsive && 'hidden lg:block')}>{label}</span> : children}
            {IconRight && !loading && <IconRight className="inline h-5 w-5 shrink-0" aria-hidden="true" />}
            {loading && IconRight && <Spinner className="h-5 w-5" />}
        </>
    );
    const iconOnly = label === undefined && children === undefined;
    const accessibleName = responsive && typeof label === 'string' ? label : iconOnly ? props.tooltip : undefined;

    if (props.href !== undefined) {
        const { href, external = false, newTab = false } = props;
        const linkProps = {
            className: cn(classes, loading && 'btn-disabled'),
            'aria-label': props['aria-label'] ?? accessibleName,
            'aria-disabled': loading || undefined,
            onClick: loading ? (event: MouseEvent) => event.preventDefault() : undefined,
        };

        if (external || newTab) {
            return (
                <a href={href} {...linkProps} {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}>
                    {content}
                </a>
            );
        }

        return (
            <Link href={href} {...linkProps}>
                {content}
            </Link>
        );
    }

    const {
        label: _label,
        icon: _icon,
        iconRight: _iconRight,
        loading: _loading,
        responsive: _responsive,
        tooltip: _tooltip,
        className: _className,
        children: _children,
        href: _href,
        type = 'button',
        disabled,
        ...rest
    } = props;

    return (
        <button type={type} className={classes} disabled={disabled || loading} aria-label={rest['aria-label'] ?? accessibleName} {...rest}>
            {content}
        </button>
    );
}
