import { screen } from '@testing-library/react';

import { props as confirmProps, shared } from '@tests/fixtures/auth/confirm-password/default';
import { props as forgotProps } from '@tests/fixtures/auth/forgot-password/default';
import { props as resetProps } from '@tests/fixtures/auth/reset-password/default';
import { lastVisit, renderPage } from '@tests/render-page';
import ConfirmPassword from '@/pages/auth/confirm-password';
import ForgotPassword from '@/pages/auth/forgot-password';
import ResetPassword from '@/pages/auth/reset-password';

describe('password reset', () => {
    it('requests a reset link and shows the status of the last request', async () => {
        const { user, visit } = renderPage(ForgotPassword, { props: forgotProps, shared, url: '/forgot-password' });

        expect(screen.getByText(forgotProps.status!)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');

        await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'jane@example.com');
        await user.click(screen.getByRole('button', { name: 'Email password reset link' }));

        expect(lastVisit(visit)).toEqual({ url: '/forgot-password', method: 'post', data: { email: 'jane@example.com' } });
    });

    it('resets the password with the token and email of the link', async () => {
        const { user, visit } = renderPage(ResetPassword, { props: resetProps, shared, url: '/reset-password/x' });

        expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue(resetProps.email);

        await user.type(screen.getByLabelText('Password'), 'new-password');
        await user.type(screen.getByLabelText('Confirm password'), 'new-password');
        await user.click(screen.getByRole('button', { name: 'Reset password' }));

        expect(lastVisit(visit)).toEqual({
            url: '/reset-password',
            method: 'post',
            data: { token: resetProps.token, email: resetProps.email, password: 'new-password', password_confirmation: 'new-password' },
        });
    });

    it('confirms the password before a secure area', async () => {
        const { user, visit } = renderPage(ConfirmPassword, { props: { ...confirmProps, status: 'Done.' }, shared, url: '/user/confirm-password' });

        expect(screen.getByText('Done.')).toBeInTheDocument();

        await user.type(screen.getByLabelText('Password'), 'password');
        await user.click(screen.getByRole('button', { name: 'Confirm' }));

        expect(lastVisit(visit)).toEqual({ url: '/user/confirm-password', method: 'post', data: { password: 'password' } });
    });
});
