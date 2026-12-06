import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { cn } from '@/lib/cn';

import { Button } from './button';
import type { IconComponent } from './icon';

interface DropdownProps {
    /** The trigger's icon; it is an icon-only button. */
    icon: IconComponent;
    /** The trigger's accessible name and tooltip. */
    label: string;
    triggerClassName?: string;
    /** Align the menu's right edge with the trigger's. */
    right?: boolean;
    /** `MenuItem`s and `MenuSeparator`s. */
    children: ReactNode;
}

/**
 * A menu opened by a button, rendered in `<body>` and positioned against the
 * viewport, so a table's overflow does not clip it. Choosing an item, a click
 * outside or Escape closes it.
 */
export function Dropdown({ icon, label, triggerClassName, right = false, children }: DropdownProps) {
    const trigger = useRef<HTMLSpanElement>(null);
    const menu = useRef<HTMLUListElement>(null);
    const [position, setPosition] = useState<{ top: number; left?: number; right?: number } | null>(null);

    useEffect(() => {
        if (!position) {
            return;
        }

        const close = (event: Event) => {
            if (
                event instanceof KeyboardEvent
                    ? event.key === 'Escape'
                    : !trigger.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)
            ) {
                setPosition(null);
            }
        };

        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', close);

        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', close);
        };
    }, [position]);

    const toggle = () => {
        const rect = trigger.current?.getBoundingClientRect();

        if (position || !rect) {
            setPosition(null);

            return;
        }

        setPosition(right ? { top: rect.bottom + 6, right: window.innerWidth - rect.right } : { top: rect.bottom + 6, left: rect.left });
    };

    return (
        <>
            <span ref={trigger} className="inline-flex">
                <Button
                    icon={icon}
                    aria-label={label}
                    tooltip={label}
                    aria-haspopup="menu"
                    aria-expanded={position !== null}
                    className={triggerClassName}
                    onClick={toggle}
                />
            </span>
            {position &&
                createPortal(
                    <ul
                        ref={menu}
                        role="menu"
                        aria-label={label}
                        className={cn('menu fixed z-50 w-auto min-w-max rounded-box border border-base-content/10 bg-base-100 p-2 shadow')}
                        style={position}
                        onClick={() => setPosition(null)}
                        onKeyDown={(event) => event.key === 'Escape' && setPosition(null)}
                    >
                        {children}
                    </ul>,
                    document.body,
                )}
        </>
    );
}
