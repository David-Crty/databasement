import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/settings/profile/default';
import { shared as oauthShared } from '@tests/fixtures/settings/profile/oauth';
import { lastVisit, renderPage } from '@tests/render-page';
import Profile from '@/pages/settings/profile';

describe('profile', () => {
    it('saves the name and email through Fortify', async () => {
        const { user, visit } = renderPage(Profile, { props, shared, url: '/settings/profile' });

        const name = screen.getByRole('textbox', { name: 'Name' });
        expect(name).toHaveValue(shared.auth.user!.name);
        await user.clear(name);
        await user.type(name, 'Jane Doe');
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(lastVisit(visit)).toEqual({
            url: '/user/profile-information',
            method: 'put',
            data: { name: 'Jane Doe', email: shared.auth.user!.email },
        });
    });

    it('locks the email of an OAuth user', () => {
        renderPage(Profile, { props, shared: oauthShared, url: '/settings/profile' });

        expect(screen.getByRole('textbox', { name: 'Email' })).toBeDisabled();
        expect(screen.getByText('Email cannot be changed for SSO/OAuth users.')).toBeInTheDocument();
    });

    it('deletes the account once the password confirms it', async () => {
        const { user, visit } = renderPage(Profile, { props, shared, url: '/settings/profile' });

        await user.click(screen.getByRole('button', { name: 'Delete account' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText('WILL NOT').tagName).toBe('STRONG');

        await user.type(dialog.getByLabelText('Password'), 'password');
        await user.click(dialog.getByRole('button', { name: 'Delete account' }));

        expect(lastVisit(visit)).toEqual({ url: '/settings/profile', method: 'delete', data: { password: 'password' } });

        await user.click(dialog.getByRole('button', { name: 'Cancel' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('asks an OAuth user for no password before deleting', async () => {
        const { user } = renderPage(Profile, { props, shared: oauthShared, url: '/settings/profile' });

        await user.click(screen.getByRole('button', { name: 'Delete account' }));

        expect(within(screen.getByRole('dialog')).queryByLabelText('Password')).not.toBeInTheDocument();
        expect(screen.queryByText(/Please enter your password/)).not.toBeInTheDocument();
    });
});
