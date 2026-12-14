import { placeFloating } from '@/lib/floating';

const viewport = { width: 1000, height: 800 };
const panel = { width: 200, height: 100 };
const at = (left: number, top: number) => ({ left, top, width: 20, height: 20 });

describe('placeFloating', () => {
    it('opens on the requested side when it fits', () => {
        expect(placeFloating(at(100, 100), panel, 'bottom', viewport)).toEqual({ top: 128, left: 100 });
        expect(placeFloating(at(100, 300), panel, 'top', viewport)).toEqual({ top: 192, left: 100 });
        expect(placeFloating(at(100, 100), panel, 'right', viewport)).toEqual({ top: 100, left: 128 });
        expect(placeFloating(at(500, 100), panel, 'left', viewport)).toEqual({ top: 100, left: 292 });
    });

    it('aligns the panel with the end of the trigger when asked', () => {
        expect(placeFloating(at(500, 100), panel, 'bottom', viewport, 'end')).toEqual({ top: 128, left: 320 });
    });

    it('centres the panel on the trigger when asked', () => {
        expect(placeFloating(at(500, 300), panel, 'top', viewport, 'center')).toEqual({ top: 192, left: 410 });
        expect(placeFloating(at(500, 300), panel, 'left', viewport, 'center')).toEqual({ top: 260, left: 292 });
    });

    it('flips to the other side when the requested one has no room', () => {
        expect(placeFloating(at(100, 750), panel, 'bottom', viewport).top).toBe(642);
        expect(placeFloating(at(100, 20), panel, 'top', viewport).top).toBe(48);
        expect(placeFloating(at(900, 100), panel, 'right', viewport).left).toBe(692);
        expect(placeFloating(at(100, 100), panel, 'left', viewport).left).toBe(128);
    });

    it('keeps the panel inside the viewport', () => {
        expect(placeFloating(at(950, 100), panel, 'bottom', viewport).left).toBe(792);
        expect(placeFloating(at(100, 790), panel, 'right', viewport).top).toBe(692);
        expect(placeFloating(at(-50, 100), panel, 'bottom', viewport).left).toBe(8);
        expect(placeFloating(at(100, 100), { width: 2000, height: 100 }, 'bottom', viewport).left).toBe(8);
    });
});
