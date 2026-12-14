import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/auth/register/default';
import { lastVisit, renderPage } from '@tests/render-page';
import Register from '@/pages/auth/register';

describe('register', () => {
    it('creates the first account, with the demo backup unless unticked', async () => {
        const { user, visit } = renderPage(Register, { props, shared, url: '/register' });

        await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Jane');
        await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'jane@example.com');
        await user.type(screen.getByLabelText('Password'), 'password1');
        await user.type(screen.getByLabelText('Confirm password'), 'password1');
        await user.click(screen.getByRole('checkbox', { name: /demo backup/ }));
        await user.click(screen.getByRole('button', { name: 'Create account' }));

        expect(lastVisit(visit)).toEqual({
            url: '/register',
            method: 'post',
            data: { name: 'Jane', email: 'jane@example.com', password: 'password1', password_confirmation: 'password1', create_demo_backup: false },
        });
    });

    it('shows each validation error next to its field', async () => {
        const { user, visit } = renderPage(Register, { props, shared, url: '/register' });
        visit.mockImplementation((_url, options) =>
            options?.onError?.({
                email: 'The email field must be a valid email address.',
                password: 'The password field must be at least 8 characters.',
            }),
        );

        await user.click(screen.getByRole('button', { name: 'Create account' }));

        const email = screen.getByRole('textbox', { name: 'Email address' });
        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(within(email.closest('fieldset')!).getByText('The email field must be a valid email address.')).toBeInTheDocument();
        expect(screen.getByText('The password field must be at least 8 characters.')).toBeInTheDocument();
    });
});
