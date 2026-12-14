import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

import { placeFloating, type FloatingAlign, type FloatingPlacement } from '@/lib/floating';

interface FloatingOptions {
    /** Where the open panel is rendered (`floatingRoot()`); null while closed. */
    root: Element | null;
    trigger: RefObject<HTMLElement | null>;
    panel: RefObject<HTMLElement | null>;
    placement: FloatingPlacement;
    align?: FloatingAlign;
    close: () => void;
    /** Whether a pointer down or a scroll inside the trigger or the panel leaves it open. */
    keepOpenWithin?: boolean;
}

/**
 * Places an open floating panel next to its trigger (it renders hidden at the
 * origin until measured), and closes it on Escape, a scroll, a resize or a
 * pointer down.
 */
export function useFloating({ root, trigger, panel, placement, align = 'start', close, keepOpenWithin = false }: FloatingOptions): void {
    const latestClose = useRef(close);

    useEffect(() => {
        latestClose.current = close;
    });

    useLayoutEffect(() => {
        const element = panel.current;
        const triggerRect = trigger.current?.getBoundingClientRect();

        if (!root || !element || !triggerRect) {
            return;
        }

        const viewport = { width: window.innerWidth, height: window.innerHeight };
        const { top, left } = placeFloating(triggerRect, element.getBoundingClientRect(), placement, viewport, align);

        Object.assign(element.style, { top: `${top}px`, left: `${left}px`, visibility: 'visible' });
    }, [root, placement, align, trigger, panel]);

    useEffect(() => {
        if (!root) {
            return;
        }

        const within = (target: EventTarget | null) =>
            keepOpenWithin && target instanceof Node && (trigger.current?.contains(target) || panel.current?.contains(target));
        const dismiss = (event: Event) => {
            if (event instanceof KeyboardEvent ? event.key === 'Escape' : !within(event.target)) {
                latestClose.current();
            }
        };

        document.addEventListener('keydown', dismiss);
        document.addEventListener('pointerdown', dismiss, true);
        window.addEventListener('scroll', dismiss, true);
        window.addEventListener('resize', dismiss);

        return () => {
            document.removeEventListener('keydown', dismiss);
            document.removeEventListener('pointerdown', dismiss, true);
            window.removeEventListener('scroll', dismiss, true);
            window.removeEventListener('resize', dismiss);
        };
    }, [root, keepOpenWithin, trigger, panel]);
}

/** The hidden, unplaced style a floating panel renders with until `useFloating` measures it. */
export const UNPLACED = { top: 0, left: 0, visibility: 'hidden' } as const;
