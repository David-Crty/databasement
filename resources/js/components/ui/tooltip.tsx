import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { UNPLACED, useFloating } from '@/hooks/use-floating';
import { floatingRoot, type FloatingPlacement } from '@/lib/floating';

interface TooltipProps {
    /** The text; without it the children render alone. */
    tip?: string;
    placement?: FloatingPlacement;
    children: ReactNode;
}

/**
 * A short text shown while the mouse is over the child or it has keyboard
 * focus, rendered in `<body>` (or the open dialog) so a table's overflow does
 * not clip it. A click, Escape or a scroll hides it. The wrapper takes no box
 * (`display: contents`), so the child keeps its place in the layout. While it
 * shows, it describes the child, unless it already is the child's name.
 */
export function Tooltip({ tip, placement = 'top', children }: TooltipProps) {
    const wrapper = useRef<HTMLSpanElement>(null);
    const anchor = useRef<HTMLElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const pointerDown = useRef(false);
    const [root, setRoot] = useState<Element | null>(null);
    const tipId = useId();

    const show = () => {
        anchor.current = (wrapper.current?.firstElementChild as HTMLElement | null) ?? wrapper.current;
        setRoot(floatingRoot(wrapper.current));
    };
    const hide = () => setRoot(null);

    useFloating({ root, trigger: anchor, panel, placement, align: 'center', close: hide });

    useLayoutEffect(() => {
        const element = anchor.current;

        if (!root || !element || !tip || element.getAttribute('aria-label') === tip) {
            return;
        }

        const own = element.getAttribute('aria-describedby');
        element.setAttribute('aria-describedby', [own, tipId].filter(Boolean).join(' '));

        return () => {
            if (own === null) {
                element.removeAttribute('aria-describedby');
            } else {
                element.setAttribute('aria-describedby', own);
            }
        };
    }, [root, tip, tipId]);

    if (!tip) {
        return children;
    }

    return (
        <span
            ref={wrapper}
            className="contents"
            onPointerEnter={(event) => event.pointerType === 'mouse' && show()}
            onPointerLeave={hide}
            onPointerDown={() => (pointerDown.current = true)}
            onClickCapture={hide}
            onFocus={() => !pointerDown.current && show()}
            onBlur={() => {
                pointerDown.current = false;
                hide();
            }}
        >
            {children}
            {root &&
                createPortal(
                    <div
                        ref={panel}
                        id={tipId}
                        role="tooltip"
                        className="pointer-events-none fixed z-50 max-w-xs rounded-field bg-neutral px-2 py-1 text-center text-sm text-neutral-content shadow"
                        style={UNPLACED}
                    >
                        {tip}
                    </div>,
                    root,
                )}
        </span>
    );
}
