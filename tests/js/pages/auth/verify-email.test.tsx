import { screen } from '@testing-library/react';

import { shared } from '@tests/fixtures/auth/register/default';
import { lastVisit, renderPage } from '@tests/render-page';
import VerifyEmail from '@/pages/auth/verify-email';

// No fixture: the page exists only if Fortify's email verification is turned on, which it is not.
describe('verify email', () => {
    it('resends the verification link', async () => {
        const { user, visit } = renderPage(VerifyEmail, {
            props: { status: 'verification-link-sent', resendUrl: '/email/verification-notification' },
            shared,
            url: '/email/verify',
        });

        expect(screen.getByText(/A new verification link has been sent/)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Resend verification email' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/email/verification-notification', method: 'post' }));

        await user.click(screen.getByRole('button', { name: 'Log out' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/logout', method: 'post' }));
    });
});
