import { router } from '@inertiajs/react';
import { act, screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/changelog/index/default';
import { renderPage } from '@tests/render-page';
import ChangelogIndex from '@/pages/changelog/index';
import type { SharedProps } from '@/types';

const render = (overrides: Partial<SharedProps> = {}) =>
    renderPage(ChangelogIndex, { props, shared: { ...shared, ...overrides } as SharedProps, url: '/changelog' });

const nav = () => within(screen.getByRole('navigation', { name: 'Main' }));

describe('app layout', () => {
    it('marks the current page and links the others', () => {
        render();

        expect(nav().getByRole('link', { name: 'Changelog' })).toHaveAttribute('aria-current', 'page');
        expect(nav().getByRole('link', { name: 'Volumes' })).toHaveAttribute('href', '/volumes');
    });

    it('shows Users only to members who may list them', () => {
        render({ auth: { ...shared.auth, can: { viewUsers: false } } });
        expect(nav().queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    });

    it('badges running jobs and warns about outdated agents', () => {
        render({
            nav: {
                runningSnapshots: 2,
                runningRestores: 0,
                outdatedAgents: [{ id: 'a1', name: 'edge-agent', version: '1.8.0' }],
                serverVersion: 'v1.11.0',
            },
        });

        expect(nav().getByRole('link', { name: /Snapshots/ })).toHaveTextContent('2');
        expect(nav().getByRole('button', { name: '1 agent needs an update' })).toBeInTheDocument();
    });

    it('closes the mobile menu once a page is picked', async () => {
        const { user } = render();
        const drawer = document.getElementById('main-drawer');

        await user.click(screen.getByLabelText('Menu'));
        expect(drawer).toBeChecked();

        await act(() => router.push({ url: '/volumes' }));
        expect(drawer).not.toBeChecked();
    });

    it('switches organization through the server', async () => {
        const { user, visit } = render({
            auth: { user: { id: 1, name: 'Admin', email: 'a@b.c', isSuperAdmin: true, isDemo: false, isOAuth: false }, can: { viewUsers: true } },
            organization: {
                current: { id: 'org-1', name: 'Default' },
                switchable: [
                    { id: 'org-1', name: 'Default' },
                    { id: 'org-2', name: 'Acme' },
                ],
            },
        });

        await user.selectOptions(screen.getByRole('combobox', { name: 'Default' }), 'org-2');

        expect(visit).toHaveBeenCalledWith(expect.objectContaining({ url: '/current-organization', method: 'put' }), {
            data: { organization_id: 'org-2' },
        });
    });

    it('hides account pages from the demo user and shows the demo banner', () => {
        render({
            app: { ...shared.app, demoMode: true },
            auth: {
                user: { id: 1, name: 'Demo', email: 'demo@example.com', isSuperAdmin: false, isDemo: true, isOAuth: false },
                can: { viewUsers: false },
            },
        });

        expect(screen.getByText("You're in demo mode. Some data modifications are disabled.")).toBeInTheDocument();
        expect(nav().queryByRole('link', { name: 'Profile' })).not.toBeInTheDocument();
        expect(nav().getByRole('link', { name: 'Preferences' })).toBeInTheDocument();
    });
});
