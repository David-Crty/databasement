import { screen, within } from '@testing-library/react';
import copy from 'copy-to-clipboard';

import { props, shared } from '@tests/fixtures/api-token/index/default';
import { lastVisit, renderPage } from '@tests/render-page';
import ApiTokenIndex from '@/pages/api-token/index';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => Promise.resolve(true)) }));

const render = (overrides: Partial<typeof props> = {}, flash = {}) =>
    renderPage(ApiTokenIndex, { props: { ...props, ...overrides }, shared, url: '/tokens', flash });

describe('API tokens', () => {
    it('lists each token with what it may do', () => {
        render();

        const [full, scoped] = screen.getAllByRole('listitem');
        expect(within(full!).getByText('Full Token')).toBeInTheDocument();
        expect(within(full!).getByText('Follow user permissions')).toBeInTheDocument();
        expect(within(full!).getByText('Run backups')).toBeInTheDocument();
        expect(within(scoped!).queryByText('Follow user permissions')).not.toBeInTheDocument();
        expect(within(scoped!).getByText('Never used')).toBeInTheDocument();
    });

    it('explains an empty list', () => {
        render({ tokens: [] });

        expect(screen.getByText('No API tokens yet. Create one to get started.')).toBeInTheDocument();
    });

    it('creates a token scoped to the chosen abilities', async () => {
        const { user, visit } = render();

        await user.click(screen.getByRole('button', { name: 'Create Token' }));
        const dialog = within(screen.getByRole('dialog'));
        await user.type(dialog.getByRole('textbox', { name: 'Token Name' }), 'CI');
        expect(dialog.queryByRole('checkbox', { name: /Run backups/ })).not.toBeInTheDocument();
        await user.click(dialog.getByRole('switch', { name: 'Follow user permissions' }));
        await user.click(dialog.getByRole('checkbox', { name: /Run backups/ }));
        await user.click(dialog.getByRole('button', { name: 'Create' }));

        expect(lastVisit(visit)).toEqual({ url: '/tokens', method: 'post', data: { name: 'CI', full_access: false, abilities: ['run-backups'] } });
    });

    it('shows a new token once, from the flash', async () => {
        const { user } = render({}, { apiToken: '1|secret' });

        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('textbox', { name: 'API Token' })).toHaveValue('1|secret');
        await user.click(dialog.getByRole('button', { name: /Copy/ }));
        expect(await dialog.findByRole('button', { name: 'Copied' })).toBeInTheDocument();

        await user.click(dialog.getByRole('button', { name: 'Done' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('says so when the browser refuses the copy', async () => {
        vi.mocked(copy).mockResolvedValueOnce(false);
        const { user } = render({}, { apiToken: '1|secret' });

        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Copy/ }));

        expect(await screen.findByText('Could not copy to the clipboard.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Copied' })).not.toBeInTheDocument();
    });

    it('revokes a token after confirming', async () => {
        const { user, visit } = render();

        await user.click(screen.getAllByRole('button', { name: 'Revoke' })[0]!);
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Revoke Token' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/tokens/${props.tokens[0]!.id}`, method: 'delete' }));
    });

    it('offers no revoke button on a token the user may not revoke', () => {
        render({ tokens: props.tokens.map((token) => ({ ...token, can: { delete: false } })) });

        expect(screen.queryByRole('button', { name: 'Revoke' })).not.toBeInTheDocument();
    });
});
