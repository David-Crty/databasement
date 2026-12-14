import { CheckCircleIcon } from '@heroicons/react/24/solid';
import type { ReactNode } from 'react';

import type { IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/cn';

type Color = 'primary' | 'info' | 'success' | 'warning' | 'error' | 'default';

const COLORS: Record<Color, [ring: string, iconBg: string, text: string]> = {
    primary: ['ring-primary/40', 'bg-primary/10', 'text-primary'],
    info: ['ring-info/40', 'bg-info/10', 'text-info'],
    success: ['ring-success/40', 'bg-success/10', 'text-success'],
    warning: ['ring-warning/40', 'bg-warning/10', 'text-warning'],
    error: ['ring-error/40', 'bg-error/10', 'text-error'],
    default: ['ring-base-300', 'bg-base-300', 'text-base-content/70'],
};

export function RadioCardGroup({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
    return (
        <div role="radiogroup" aria-label={label} className={cn('grid gap-2 rounded-xl bg-base-200 p-2', className)}>
            {children}
        </div>
    );
}

interface RadioCardProps {
    name: string;
    value: string;
    label: ReactNode;
    hint?: ReactNode;
    icon?: IconComponent;
    checked: boolean;
    onChange: (value: string) => void;
    color?: Color;
    horizontal?: boolean;
    disabled?: boolean;
    children?: ReactNode;
}

/**
 * One option of a radio group shown as a card, with a check on the selected
 * one.
 */
export function RadioCard({
    name,
    value,
    label,
    hint,
    icon: Icon,
    checked,
    onChange,
    color = 'primary',
    horizontal = false,
    disabled = false,
    children,
}: RadioCardProps) {
    const [ring, iconBg, text] = COLORS[color];

    return (
        <label
            className={cn(
                'group relative rounded-lg px-3 py-3 transition-shadow duration-300 ease-out',
                horizontal ? 'flex items-center gap-3 text-left' : 'flex flex-col items-center gap-1.5 text-center',
                checked ? `bg-base-100 shadow-sm ring-1 ${ring}` : 'hover:bg-base-100 hover:shadow-md',
                disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-base-200',
            )}
        >
            <input
                type="radio"
                name={name}
                value={value}
                checked={checked}
                disabled={disabled}
                className="sr-only"
                onChange={() => onChange(value)}
            />

            {Icon && (
                <span className={cn('shrink-0 rounded-md p-1.5', checked ? `${iconBg} ${text}` : 'bg-base-100 text-base-content/60')}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
            )}

            <span className={horizontal ? 'min-w-0 flex-1' : 'block'}>
                <span className={cn('block text-sm leading-tight font-semibold', checked ? 'text-base-content' : 'text-base-content/70')}>
                    {label}
                </span>
                {hint && (
                    <span className={cn('mt-0.5 block text-xs leading-snug', checked ? 'text-base-content/60' : 'text-base-content/40')}>{hint}</span>
                )}
                {children && <span className="mt-1.5 block">{children}</span>}
            </span>

            <CheckCircleIcon
                className={cn(
                    'h-4 w-4 transition-opacity',
                    horizontal ? 'shrink-0' : 'absolute top-2 right-2',
                    checked ? text : disabled ? 'opacity-0' : 'text-base-content/30 opacity-0 group-hover:opacity-100',
                )}
                aria-hidden="true"
            />
        </label>
    );
}
