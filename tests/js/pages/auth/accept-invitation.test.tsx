import { screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/auth/accept-invitation/default';
import { lastVisit, renderPage } from '@tests/render-page';
import AcceptInvitation from '@/pages/auth/accept-invitation';

describe('accept invitation', () => {
    it('greets the invited user and sets their password', async () => {
        const { user, visit } = renderPage(AcceptInvitation, { props, shared, url: `/invitation/${props.token}` });

        expect(screen.getByText('Welcome, Invited User! Set your password to complete your account setup.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Email address' })).toHaveValue('invited@example.com');

        await user.type(screen.getByLabelText('Password'), 'newpassword123');
        await user.type(screen.getByLabelText('Confirm password'), 'newpassword123');
        await user.click(screen.getByRole('button', { name: 'Complete registration' }));

        expect(lastVisit(visit)).toEqual({
            url: `/invitation/${props.token}`,
            method: 'put',
            data: { password: 'newpassword123', password_confirmation: 'newpassword123' },
        });
    });

    it('keeps the error when the failed submit clears the password fields', async () => {
        const { user, visit } = renderPage(AcceptInvitation, { props, shared, url: `/invitation/${props.token}` });
        visit.mockImplementation((_url, options) => options?.onError?.({ password: 'The password field confirmation does not match.' }));

        await user.type(screen.getByLabelText('Password'), 'newpassword123');
        await user.type(screen.getByLabelText('Confirm password'), 'other');
        await user.click(screen.getByRole('button', { name: 'Complete registration' }));

        expect(screen.getByLabelText('Password')).toHaveValue('');
        expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');

        await user.type(screen.getByLabelText('Password'), 'x');

        expect(screen.getByLabelText('Password')).not.toHaveAttribute('aria-invalid');
    });
});
