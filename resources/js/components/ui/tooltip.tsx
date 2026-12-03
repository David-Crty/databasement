import { useRef, useState, type ReactNode } from 'react';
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
 * (`display: contents`), so the child keeps its place in the layout.
 */
export function Tooltip({ tip, placement = 'top', children }: TooltipProps) {
    const wrapper = useRef<HTMLSpanElement>(null);
    const anchor = useRef<HTMLElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const pointerDown = useRef(false);
    const [root, setRoot] = useState<Element | null>(null);

    const show = () => {
        anchor.current = (wrapper.current?.firstElementChild as HTMLElement | null) ?? wrapper.current;
        setRoot(floatingRoot(wrapper.current));
    };
    const hide = () => setRoot(null);

    useFloating({ root, trigger: anchor, panel, placement, align: 'center', close: hide });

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
