import { useRef, useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface PopoverProps {
    /** The content of the trigger button. */
    trigger: ReactNode;
    /** The trigger's accessible name when it shows only an icon. */
    label?: string;
    triggerClassName?: string;
    className?: string;
    /** Where the panel opens relative to the trigger. */
    placement?: 'right' | 'bottom' | 'top';
    children: ReactNode;
}

/**
 * Details shown on hover or focus, positioned against the viewport so it is
 * not clipped by a scrolling table or the sidebar.
 */
export function Popover({ trigger, label, triggerClassName, className, placement = 'bottom', children }: PopoverProps) {
    const button = useRef<HTMLButtonElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

    const show = () => {
        window.clearTimeout(timer.current);
        const rect = button.current?.getBoundingClientRect();

        if (!rect) {
            return;
        }

        setPosition(
            placement === 'right'
                ? { top: rect.top, left: rect.right + 8 }
                : placement === 'top'
                  ? { top: rect.top - 8, left: rect.left }
                  : { top: rect.bottom + 8, left: rect.left },
        );
    };
    const hide = () => {
        timer.current = window.setTimeout(() => setPosition(null), 200);
    };

    return (
        <>
            <button
                ref={button}
                type="button"
                className={cn('flex cursor-help', triggerClassName)}
                aria-label={label}
                onMouseEnter={show}
                onMouseLeave={hide}
                onFocus={show}
                onBlur={hide}
            >
                {trigger}
            </button>
            {position && (
                <div
                    role="tooltip"
                    onMouseEnter={show}
                    onMouseLeave={hide}
                    className={cn(
                        'fixed z-50 m-0 rounded-md border border-base-content/10 bg-base-100 p-3 text-sm shadow-xl',
                        placement === 'top' && '-translate-y-full',
                        className,
                    )}
                    style={{ top: position.top, left: position.left }}
                >
                    {children}
                </div>
            )}
        </>
    );
}
