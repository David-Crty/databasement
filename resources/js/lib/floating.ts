export type FloatingPlacement = 'top' | 'bottom' | 'left' | 'right';

interface Box {
    top: number;
    left: number;
    width: number;
    height: number;
}

interface Size {
    width: number;
    height: number;
}

const GAP = 8;
const MARGIN = 8;

/**
 * Where a fixed panel goes next to its trigger: on the requested side, or the
 * opposite one when it does not fit there but fits on the other, aligned with
 * the trigger's start or centre, then kept inside the viewport.
 */
export function placeFloating(
    trigger: Box,
    panel: Size,
    placement: FloatingPlacement,
    viewport: Size,
    align: 'start' | 'center' = 'start',
): { top: number; left: number } {
    const vertical = placement === 'top' || placement === 'bottom';
    let top: number;
    let left: number;

    if (vertical) {
        const below = trigger.top + trigger.height + GAP;
        const above = trigger.top - GAP - panel.height;

        top = side(placement === 'bottom', below, above, below + panel.height <= viewport.height - MARGIN, above >= MARGIN);
        left = align === 'center' ? trigger.left + (trigger.width - panel.width) / 2 : trigger.left;
    } else {
        const after = trigger.left + trigger.width + GAP;
        const before = trigger.left - GAP - panel.width;

        left = side(placement === 'right', after, before, after + panel.width <= viewport.width - MARGIN, before >= MARGIN);
        top = align === 'center' ? trigger.top + (trigger.height - panel.height) / 2 : trigger.top;
    }

    return {
        top: clamp(top, MARGIN, viewport.height - MARGIN - panel.height),
        left: clamp(left, MARGIN, viewport.width - MARGIN - panel.width),
    };
}

/**
 * The requested side unless only the other one fits.
 */
function side(wantsAfter: boolean, after: number, before: number, fitsAfter: boolean, fitsBefore: boolean): number {
    return wantsAfter ? (fitsAfter || !fitsBefore ? after : before) : fitsBefore || !fitsAfter ? before : after;
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
}

/**
 * Where a floating panel is rendered: the open dialog holding its trigger
 * (the top layer covers anything outside it), or `<body>`.
 */
export function floatingRoot(trigger: Element | null): Element {
    return trigger?.closest('dialog') ?? document.body;
}
