import { screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/settings/password/default';
import { lastVisit, renderPage } from '@tests/render-page';
import Password from '@/pages/settings/password';

describe('password', () => {
    it('changes the password through Fortify', async () => {
        const { user, visit } = renderPage(Password, { props, shared, url: '/settings/password' });

        await user.type(screen.getByLabelText('Current password'), 'password');
        await user.type(screen.getByLabelText('New password'), 'new-password');
        await user.type(screen.getByLabelText('Confirm password'), 'new-password');
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(lastVisit(visit)).toEqual({
            url: '/user/password',
            method: 'put',
            data: { current_password: 'password', password: 'new-password', password_confirmation: 'new-password' },
        });
    });

    it('shows a wrong current password next to its field', async () => {
        const { user, visit } = renderPage(Password, { props, shared, url: '/settings/password' });
        visit.mockImplementation((_url, options) => options?.onError?.({ current_password: 'The password is incorrect.' }));

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(screen.getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByText('The password is incorrect.')).toBeInTheDocument();
    });

    it('reveals a password on demand', async () => {
        const { user } = renderPage(Password, { props, shared, url: '/settings/password' });
        const field = screen.getByLabelText('New password');

        expect(field).toHaveAttribute('type', 'password');
        await user.click(screen.getAllByRole('button', { name: 'Show' })[1]!);
        expect(field).toHaveAttribute('type', 'text');
        await user.click(screen.getByRole('button', { name: 'Hide' }));
        expect(field).toHaveAttribute('type', 'password');
    });
});
