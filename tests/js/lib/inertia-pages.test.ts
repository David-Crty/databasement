import { isInertiaPage } from '@/lib/inertia-pages';

describe('isInertiaPage', () => {
    it('matches a ported section and the pages below it', () => {
        expect(isInertiaPage('/volumes')).toBe(true);
        expect(isInertiaPage('http://localhost/volumes/abc/edit')).toBe(true);
        expect(isInertiaPage('/dashboard')).toBe(false);
    });

    it('matches an exact path without the pages below it', () => {
        expect(isInertiaPage('/database-servers?search=prod')).toBe(true);
        expect(isInertiaPage('/database-servers/create')).toBe(false);
    });
});
