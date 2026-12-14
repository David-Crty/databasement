import { fireEvent, screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/auth/two-factor-challenge/default';
import { lastVisit, renderPage } from '@tests/render-page';
import TwoFactorChallenge from '@/pages/auth/two-factor-challenge';

const digit = (n: number) => screen.getByRole('textbox', { name: `Authentication Code ${n}` });

describe('two-factor challenge', () => {
    it('sends the code typed one digit per box, starting in the first box', async () => {
        const { user, visit } = renderPage(TwoFactorChallenge, { props, shared, url: '/two-factor-challenge' });

        expect(digit(1)).toHaveFocus();
        await user.keyboard('12345');
        await user.keyboard('{Backspace}{Backspace}');
        expect(digit(4)).toHaveValue('');
        await user.keyboard('456');
        await user.click(screen.getByRole('button', { name: 'Continue' }));

        expect(lastVisit(visit)).toEqual({ url: '/two-factor-challenge', method: 'post', data: { code: '123456' } });
    });

    it('fills every box from a pasted code', async () => {
        const { user, visit } = renderPage(TwoFactorChallenge, { props, shared, url: '/two-factor-challenge' });

        fireEvent.paste(digit(1), { clipboardData: { getData: () => '987 654' } });
        expect(digit(6)).toHaveValue('4');

        await user.click(screen.getByRole('button', { name: 'Continue' }));
        expect(lastVisit(visit).data).toEqual({ code: '987654' });
    });

    it('switches to a recovery code and shows its error', async () => {
        const { user, visit } = renderPage(TwoFactorChallenge, { props, shared, url: '/two-factor-challenge' });
        visit.mockImplementation((_url, options) => options?.onError?.({ recovery_code: 'The provided two factor recovery code was invalid.' }));

        await user.click(screen.getByRole('button', { name: 'login using a recovery code' }));
        expect(screen.getByRole('heading', { name: 'Recovery Code' })).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Recovery Code' }), 'abcd-efgh');
        await user.click(screen.getByRole('button', { name: 'Continue' }));

        expect(lastVisit(visit).data).toEqual({ recovery_code: 'abcd-efgh' });
        expect(screen.getByText('The provided two factor recovery code was invalid.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'login using an authentication code' }));
        expect(digit(1)).toBeInTheDocument();
    });
});
