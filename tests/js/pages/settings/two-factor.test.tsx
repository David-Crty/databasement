import { router } from '@inertiajs/react';
import { screen, waitFor, within } from '@testing-library/react';
import type { HttpRequestConfig } from '@inertiajs/core';
import copy from 'copy-to-clipboard';

import { props as disabled, shared } from '@tests/fixtures/settings/two-factor/default';
import { props as enabled } from '@tests/fixtures/settings/two-factor/enabled';
import { fakeHttp, requestTo, sentRequests } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import TwoFactor from '@/pages/settings/two-factor';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => Promise.resolve(true)) }));

const QR = '<svg data-testid="qr"></svg>';

/**
 * Fortify's JSON endpoints, as the page calls them.
 */
type Answer = { status?: number; body: unknown };

function fortify(overrides: Partial<Record<string, Answer | (() => Answer)>> = {}) {
    return fakeHttp((config: HttpRequestConfig) => {
        const answers: Record<string, Answer | (() => Answer)> = {
            'post /user/two-factor-authentication': { body: '' },
            'get /user/two-factor-qr-code': { body: { svg: QR, url: 'otpauth://x' } },
            'get /user/two-factor-secret-key': { body: { secretKey: 'SECRETKEY123' } },
            'post /user/confirmed-two-factor-authentication': { body: '' },
            'get /user/two-factor-recovery-codes': { body: ['code-one', 'code-two'] },
            'post /user/two-factor-recovery-codes': { body: '' },
            ...overrides,
        };
        const key = `${config.method.toLowerCase()} ${new URL(config.url, 'http://localhost').pathname}`;

        const answer = answers[key] ?? { status: 404, body: {} };

        return typeof answer === 'function' ? answer() : answer;
    });
}

describe('two-factor settings', () => {
    it('enables two-factor, shows the setup key, and confirms with a code from the app', async () => {
        const request = fortify();
        const { user } = renderPage(TwoFactor, { props: disabled, shared, url: '/settings/two-factor' });

        expect(screen.getByText('Disabled')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Enable 2FA' }));

        const dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByRole('heading', { name: 'Enable Two-Factor Authentication' })).toBeInTheDocument();
        expect(await dialog.findByDisplayValue('SECRETKEY123')).toBeInTheDocument();
        expect(dialog.getByTestId('qr')).toBeInTheDocument();
        await user.click(dialog.getByRole('button', { name: 'Copy' }));
        expect(copy).toHaveBeenCalledWith('SECRETKEY123');
        expect(await dialog.findByRole('button', { name: 'Copied' })).toBeInTheDocument();

        await user.click(dialog.getByRole('button', { name: 'Continue' }));
        expect(dialog.getByRole('heading', { name: 'Verify Authentication Code' })).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Confirm' })).toBeDisabled();

        await user.click(dialog.getByRole('textbox', { name: 'Authentication Code 1' }));
        await user.keyboard('123456');
        await user.click(dialog.getByRole('button', { name: 'Confirm' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(requestTo(request, '/confirmed-two-factor-authentication').json).toEqual({ code: '123456' });
        expect(router.reload).toHaveBeenCalledWith();
    });

    it('keeps the dialog open on a wrong code, and goes back to the QR code', async () => {
        fortify({
            'post /user/confirmed-two-factor-authentication': {
                status: 422,
                body: { message: 'Invalid', errors: { code: ['The provided two factor authentication code was invalid.'] } },
            },
        });
        const { user } = renderPage(TwoFactor, { props: disabled, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'Enable 2FA' }));
        const dialog = within(await screen.findByRole('dialog'));
        await user.click(dialog.getByRole('button', { name: 'Continue' }));
        await user.click(dialog.getByRole('textbox', { name: 'Authentication Code 1' }));
        await user.keyboard('000000');
        await user.click(dialog.getByRole('button', { name: 'Confirm' }));

        expect(await dialog.findByText('The provided two factor authentication code was invalid.')).toBeInTheDocument();

        await user.click(dialog.getByRole('button', { name: 'Back' }));
        expect(dialog.getByRole('heading', { name: 'Enable Two-Factor Authentication' })).toBeInTheDocument();
    });

    it('is enabled at once when no confirmation is required', async () => {
        fortify();
        const { user } = renderPage(TwoFactor, { props: { ...disabled, requiresConfirmation: false }, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'Enable 2FA' }));
        const dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByRole('heading', { name: 'Two-Factor Authentication Enabled' })).toBeInTheDocument();

        await user.click(dialog.getAllByRole('button', { name: 'Close' }).at(-1)!);
        expect(router.reload).toHaveBeenCalledWith();
    });

    it('reports setup data it could not fetch', async () => {
        fortify({ 'get /user/two-factor-secret-key': { status: 500, body: {} } });
        const { user } = renderPage(TwoFactor, { props: disabled, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'Enable 2FA' }));

        const dialog = within(await screen.findByRole('dialog'));
        expect(await dialog.findByText('Failed to fetch setup data.')).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Continue' })).toBeDisabled();
    });

    it('reports a setup that could not be started, and lets the user try again', async () => {
        fortify({ 'post /user/two-factor-authentication': { status: 500, body: {} } });
        const { user } = renderPage(TwoFactor, { props: disabled, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'Enable 2FA' }));
        const dialog = within(await screen.findByRole('dialog'));
        expect(await dialog.findByText('Failed to fetch setup data.')).toBeInTheDocument();

        fortify();
        await user.click(dialog.getAllByRole('button', { name: 'Close' }).at(-1)!);
        await user.click(screen.getByRole('button', { name: 'Enable 2FA' }));

        const retry = within(await screen.findByRole('dialog'));
        expect(await retry.findByDisplayValue('SECRETKEY123')).toBeInTheDocument();
        expect(retry.queryByText('Failed to fetch setup data.')).not.toBeInTheDocument();
        expect(retry.getByRole('button', { name: 'Continue' })).toBeEnabled();
    });

    it('shows the recovery codes only when asked, and regenerates them', async () => {
        let regenerated = false;
        const request = fortify({
            'post /user/two-factor-recovery-codes': () => {
                regenerated = true;

                return { body: '' };
            },
            'get /user/two-factor-recovery-codes': () => ({ body: regenerated ? ['code-three', 'code-four'] : ['code-one', 'code-two'] }),
        });
        const { user } = renderPage(TwoFactor, { props: enabled, shared, url: '/settings/two-factor' });

        expect(screen.getByText('Enabled')).toBeInTheDocument();
        expect(request).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'View Recovery Codes' }));
        const list = await screen.findByRole('list', { name: 'Recovery codes' });
        expect(
            within(list)
                .getAllByRole('listitem')
                .map((item) => item.textContent),
        ).toEqual(['code-one', 'code-two']);

        await user.click(screen.getByRole('button', { name: 'Regenerate Codes' }));
        await waitFor(() =>
            expect(
                within(screen.getByRole('list', { name: 'Recovery codes' }))
                    .getAllByRole('listitem')
                    .map((item) => item.textContent),
            ).toEqual(['code-three', 'code-four']),
        );
        expect(sentRequests(request).map(({ method }) => method)).toEqual(['get', 'post', 'get']);

        await user.click(screen.getByRole('button', { name: 'Hide Recovery Codes' }));
        expect(screen.queryByRole('list', { name: 'Recovery codes' })).not.toBeInTheDocument();
    });

    it('keeps the recovery codes and reports a regeneration that failed', async () => {
        fortify({ 'post /user/two-factor-recovery-codes': { status: 500, body: {} } });
        const { user } = renderPage(TwoFactor, { props: enabled, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'View Recovery Codes' }));
        await screen.findByRole('list', { name: 'Recovery codes' });
        await user.click(screen.getByRole('button', { name: 'Regenerate Codes' }));

        expect(await screen.findByText('Failed to regenerate recovery codes')).toBeInTheDocument();
        expect(within(screen.getByRole('list', { name: 'Recovery codes' })).getAllByRole('listitem')).toHaveLength(2);
    });

    it('reports recovery codes it could not load', async () => {
        fortify({ 'get /user/two-factor-recovery-codes': { status: 500, body: {} } });
        const { user } = renderPage(TwoFactor, { props: enabled, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'View Recovery Codes' }));

        expect(await screen.findByText('Failed to load recovery codes')).toBeInTheDocument();
    });

    it('disables two-factor through Fortify', async () => {
        const { user, visit } = renderPage(TwoFactor, { props: enabled, shared, url: '/settings/two-factor' });

        await user.click(screen.getByRole('button', { name: 'Disable 2FA' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/user/two-factor-authentication', method: 'delete' }));
    });
});
