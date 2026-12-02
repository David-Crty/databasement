import { screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/auth/login/default';
import { props as oauthOnly } from '@tests/fixtures/auth/login/oauth-only';
import { lastVisit, renderPage } from '@tests/render-page';
import Login from '@/pages/auth/login';

describe('login', () => {
    it('signs in with email and password', async () => {
        const { user, visit } = renderPage(Login, { props, shared, url: '/login' });

        await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'jane@example.com');
        await user.type(screen.getByLabelText('Password'), 'secret');
        await user.click(screen.getByRole('checkbox', { name: 'Remember me' }));
        await user.click(screen.getByRole('button', { name: 'Log in' }));

        expect(lastVisit(visit)).toEqual({ url: '/login', method: 'post', data: { email: 'jane@example.com', password: 'secret', remember: true } });
        expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/forgot-password');
    });

    it('reports a failed sign-in above the form', async () => {
        const { user, visit } = renderPage(Login, { props, shared, url: '/login' });
        visit.mockImplementation((_url, options) => options?.onError?.({ email: 'These credentials do not match our records.' }));

        await user.click(screen.getByRole('button', { name: 'Log in' }));

        expect(screen.getByRole('alert')).toHaveTextContent('These credentials do not match our records.');
    });

    it('shows the status and the error a redirect left', () => {
        renderPage(Login, {
            props: { ...props, status: 'Your account has been deleted.', error: 'Please complete your registration first.' },
            shared,
            url: '/login',
        });

        expect(screen.getByText('Your account has been deleted.')).toBeInTheDocument();
        expect(screen.getByText('Please complete your registration first.')).toBeInTheDocument();
    });

    it('offers only the identity providers in OAuth-only mode, as full page loads', () => {
        renderPage(Login, { props: oauthOnly, shared, url: '/login' });

        expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
        expect(screen.getByText('Sign in with your identity provider to continue')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Continue with GitHub' })).toHaveAttribute('href', oauthOnly.providers[0]!.url);
    });

    it('warns when OAuth-only mode has no provider', () => {
        renderPage(Login, { props: { ...oauthOnly, providers: [] }, shared, url: '/login' });

        expect(screen.getByText(/no OAuth providers are configured/)).toBeInTheDocument();
    });

    it('lists the providers below the password form, each with its icon', () => {
        const providers = ['google', 'gitlab', 'oidc'].map((key) => ({ key, label: key.toUpperCase(), url: `/oauth/${key}/redirect` }));
        renderPage(Login, { props: { ...props, providers, canResetPassword: false }, shared, url: '/login' });

        expect(screen.getByText('or continue with')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Continue with GITLAB' })).toHaveAttribute('href', '/oauth/gitlab/redirect');
        expect(screen.getAllByRole('link', { name: /^Continue with/ })).toHaveLength(3);
        expect(screen.queryByRole('link', { name: 'Forgot your password?' })).not.toBeInTheDocument();
    });

    it('pre-fills the demo credentials in demo mode', () => {
        renderPage(Login, {
            props: { ...props, demoCredentials: { email: 'demo@example.com', password: 'demo' } },
            shared: { ...shared, app: { ...shared.app, demoMode: true } },
            url: '/login',
        });

        expect(screen.getByText('Demo mode: credentials are pre-filled. Just click Log in!')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Email address' })).toHaveValue('demo@example.com');
        expect(screen.getByLabelText('Password')).toHaveValue('demo');
    });
});
