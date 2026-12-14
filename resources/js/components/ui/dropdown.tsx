import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { UNPLACED, useFloating } from '@/hooks/use-floating';
import { floatingRoot } from '@/lib/floating';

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
 * A menu opened by a button, rendered in `<body>` (or the open dialog) and
 * placed by `useFloating`, so a table's overflow does not clip it. Opening it
 * focuses its first item; choosing an item, a click outside, Escape, Tab, a
 * scroll or a resize closes it, and focus goes back to the button if it was in
 * the menu (so Tab carries on from the button).
 */
export function Dropdown({ icon, label, triggerClassName, right = false, children }: DropdownProps) {
    const trigger = useRef<HTMLSpanElement>(null);
    const menu = useRef<HTMLUListElement>(null);
    const [root, setRoot] = useState<Element | null>(null);

    const close = () => {
        const focusWasInMenu = menu.current?.contains(document.activeElement) ?? false;

        setRoot(null);

        if (focusWasInMenu) {
            trigger.current?.querySelector('button')?.focus();
        }
    };

    useFloating({ root, trigger, panel: menu, placement: 'bottom', align: right ? 'end' : 'start', close, keepOpenWithin: true });

    useEffect(() => {
        if (root) {
            menu.current?.querySelector<HTMLElement>('a, button')?.focus();
        }
    }, [root]);

    return (
        <>
            <span ref={trigger} className="inline-flex">
                <Button
                    icon={icon}
                    aria-label={label}
                    tooltip={label}
                    aria-haspopup="menu"
                    aria-expanded={root !== null}
                    className={triggerClassName}
                    onClick={() => (root ? close() : setRoot(floatingRoot(trigger.current)))}
                />
            </span>
            {root &&
                createPortal(
                    <ul
                        ref={menu}
                        role="menu"
                        aria-label={label}
                        className="menu fixed z-50 max-h-[calc(100vh-1rem)] w-auto min-w-max flex-nowrap overflow-y-auto rounded-box border border-base-content/10 bg-base-100 p-2 shadow"
                        style={UNPLACED}
                        onClick={close}
                        onKeyDown={(event) => event.key === 'Tab' && close()}
                    >
                        {children}
                    </ul>,
                    root,
                )}
        </>
    );
}
