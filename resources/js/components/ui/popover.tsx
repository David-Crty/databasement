import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { UNPLACED, useFloating } from '@/hooks/use-floating';
import { cn } from '@/lib/cn';
import { floatingRoot, type FloatingPlacement } from '@/lib/floating';

interface PopoverProps {
    /** The content of the trigger button. */
    trigger: ReactNode;
    /** The trigger's accessible name when it shows only an icon. */
    label?: string;
    triggerClassName?: string;
    className?: string;
    /** Where the panel opens relative to the trigger; it flips when that side has no room. */
    placement?: FloatingPlacement;
    /** What a click on the trigger does instead of pinning the panel open. */
    onClick?: () => void;
    children: ReactNode;
}

/**
 * Details shown on hover, keyboard focus or a tap. The panel is rendered in
 * `<body>` (or the open dialog) and kept inside the viewport, so a scrolling
 * table or the sidebar does not clip it. Escape, a click outside or a scroll
 * closes it.
 */
export function Popover({ trigger, label, triggerClassName, className, placement = 'bottom', onClick, children }: PopoverProps) {
    const id = useId();
    const button = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const pointerDown = useRef(false);
    /** Where the open panel is rendered; null while closed. */
    const [root, setRoot] = useState<Element | null>(null);
    const [pinned, setPinned] = useState(false);
    const open = root !== null;

    const show = () => {
        window.clearTimeout(timer.current);
        setRoot(floatingRoot(button.current));
    };
    const hide = () => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setRoot(null), 200);
    };
    const close = () => {
        window.clearTimeout(timer.current);
        setRoot(null);
        setPinned(false);
    };

    useEffect(() => () => window.clearTimeout(timer.current), []);
    useFloating({ root, trigger: button, panel, placement, close, keepOpenWithin: true });

    return (
        <>
            <button
                ref={button}
                type="button"
                className={cn('flex cursor-help', triggerClassName)}
                aria-label={label}
                aria-describedby={open ? id : undefined}
                onPointerEnter={(event) => event.pointerType === 'mouse' && show()}
                onPointerLeave={(event) => event.pointerType === 'mouse' && !pinned && hide()}
                onPointerDown={() => (pointerDown.current = true)}
                onFocus={() => !pointerDown.current && show()}
                onBlur={() => {
                    pointerDown.current = false;

                    if (!pinned) {
                        hide();
                    }
                }}
                onClick={() => {
                    pointerDown.current = false;

                    if (onClick) {
                        close();
                        onClick();
                    } else if (pinned) {
                        close();
                    } else {
                        show();
                        setPinned(true);
                    }
                }}
            >
                {trigger}
            </button>
            {root &&
                createPortal(
                    <div
                        ref={panel}
                        id={id}
                        role="tooltip"
                        onPointerEnter={show}
                        onPointerLeave={() => !pinned && hide()}
                        className={cn(
                            'fixed z-50 m-0 max-w-[calc(100vw-1rem)] rounded-md border border-base-content/10 bg-base-100 p-3 text-sm shadow-xl',
                            className,
                        )}
                        style={UNPLACED}
                    >
                        {children}
                    </div>,
                    root,
                )}
        </>
    );
}
