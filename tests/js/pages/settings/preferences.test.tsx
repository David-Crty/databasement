import { screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/settings/preferences/default';
import { lastVisit, renderPage } from '@tests/render-page';
import Preferences from '@/pages/settings/preferences';

describe('preferences', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.removeAttribute('data-theme');
    });

    it('marks the current language and switches through the server', async () => {
        const { user, visit } = renderPage(Preferences, { props, shared, url: '/settings/preferences' });

        expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
        await user.click(screen.getByRole('button', { name: 'Français' }));

        expect(lastVisit(visit)).toEqual({ url: '/settings/preferences', method: 'put', data: { locale: 'fr' } });
    });

    it('applies and remembers a theme in this browser', async () => {
        const { user } = renderPage(Preferences, { props, shared, url: '/settings/preferences' });

        expect(screen.getByRole('button', { name: 'dark' })).toHaveAttribute('aria-pressed', 'true');
        await user.click(screen.getByRole('button', { name: 'cupcake' }));

        expect(localStorage.getItem('theme')).toBe('cupcake');
        expect(document.documentElement).toHaveAttribute('data-theme', 'cupcake');
        expect(screen.getByRole('button', { name: 'cupcake' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('follows a light system preference when no theme is stored', () => {
        vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('light') }));
        renderPage(Preferences, { props, shared, url: '/settings/preferences' });
        vi.unstubAllGlobals();

        expect(screen.getByRole('button', { name: 'light' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('starts from the stored theme', () => {
        localStorage.setItem('theme', 'nord');
        renderPage(Preferences, { props, shared, url: '/settings/preferences' });

        expect(screen.getByRole('button', { name: 'nord' })).toHaveAttribute('aria-pressed', 'true');
    });
});
