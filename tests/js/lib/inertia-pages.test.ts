import { isInertiaPage } from '@/lib/inertia-pages';

describe('isInertiaPage', () => {
    it('matches a ported section and the pages below it', () => {
        expect(isInertiaPage('/volumes')).toBe(true);
        expect(isInertiaPage('http://localhost/volumes/abc/edit')).toBe(true);
        expect(isInertiaPage('/adminer')).toBe(false);
    });
});
