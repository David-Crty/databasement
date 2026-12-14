import { router } from '@inertiajs/react';
import { act, screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/user/index/default';
import { fakeHttp, firstRequest } from '@tests/fake-http';
import { lastVisit, lastVisitOptions, renderPage } from '@tests/render-page';
import UserIndex from '@/pages/user/index';

vi.mock('copy-to-clipboard', () => ({ default: vi.fn(() => Promise.resolve(true)) }));

const table = () => within(screen.getByRole('table'));
const row = (name: string) => within(table().getByText(name).closest('tr')!);
const pete = props.users.data.find((user) => user.name === 'Pending Pete')!;

const render = (overrides: Partial<typeof props> = {}, flash = {}) =>
    renderPage(UserIndex, { props: { ...props, ...overrides }, shared, url: '/users', flash });

describe('users index', () => {
    it("shows each member's role and status, and only the actions allowed on them", () => {
        render();

        expect(row('Ann Manager').getByText('(You)')).toBeInTheDocument();
        expect(row('Ann Manager').queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        expect(row('Super Sue').getByText('Super Admin')).toBeInTheDocument();
        expect(row('Super Sue').queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        expect(row('Pending Pete').getByText('Viewer')).toBeInTheDocument();
        expect(row('Pending Pete').getByText('Pending')).toBeInTheDocument();
        expect(row('Pending Pete').getByRole('link', { name: 'Edit' })).toHaveAttribute('href', `/users/${pete.id}/edit`);
        expect(screen.getByRole('link', { name: 'Add User' })).toBeInTheDocument();
    });

    it('filters by role through the URL', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = render();

        await user.selectOptions(screen.getAllByRole('combobox', { name: 'Role' })[0]!, 'member');

        await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/users', expect.objectContaining({ role: 'member' }), expect.anything()));
    });

    it('explains an empty list, differently when filtering', () => {
        const empty = { users: { ...props.users, data: [] } };

        const { unmount } = render(empty);
        expect(screen.getByText('No users yet.')).toBeInTheDocument();
        unmount();

        render({ ...empty, filters: { ...props.filters, values: { search: '', role: '', status: 'pending' } } });
        expect(screen.getByText('No users found matching your filters.')).toBeInTheDocument();
    });

    it('deletes a user after confirming, keeping their resources', async () => {
        const { user, visit } = render();

        await user.click(row('Pending Pete').getByRole('button', { name: 'Delete' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText('WILL NOT')).toBeInTheDocument();
        await user.click(dialog.getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/users/${pete.id}`, method: 'delete' }));
    });

    it('explains why a user cannot be removed from the organization', async () => {
        const { user } = render();

        await user.click(row('Pending Pete').getByRole('button', { name: 'Remove from organization' }));

        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText(pete.removeBlockedReason!)).toBeInTheDocument();
        expect(dialog.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    });

    it('removes a member of several organizations after confirming', async () => {
        const { user, visit } = render({ users: { ...props.users, data: [{ ...pete, removeBlockedReason: null }] } });

        await user.click(table().getByRole('button', { name: 'Remove from organization' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/users/${pete.id}/membership`, method: 'delete' }));
    });

    it('keeps the dialog open with the reason when the server refuses the removal', async () => {
        const { user, visit } = render({ users: { ...props.users, data: [{ ...pete, removeBlockedReason: null }] } });

        await user.click(table().getByRole('button', { name: 'Remove from organization' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
        act(() => lastVisitOptions(visit).onError?.({ user: 'This user only belongs to this organization.' }));

        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText('This user only belongs to this organization.')).toBeInTheDocument();
        expect(dialog.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    });

    it("fetches a pending user's invitation link to copy", async () => {
        const request = fakeHttp(() => ({ body: { url: 'http://localhost/invitation/abc' } }));
        const { user } = render();

        await user.click(row('Pending Pete').getByRole('button', { name: 'Copy Invitation Link' }));

        const dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByRole('heading', { name: 'Invitation Link' })).toBeInTheDocument();
        expect(dialog.getByRole('textbox')).toHaveValue('http://localhost/invitation/abc');
        expect(firstRequest(request).url).toContain(`/users/${pete.id}/invitation-link`);

        await user.click(dialog.getByRole('button', { name: /Copy/ }));
        expect(await dialog.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
        await user.click(dialog.getByRole('button', { name: 'Close' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it("shows a new user's invitation link once, from the flash", () => {
        render({}, { invitationUrl: 'http://localhost/invitation/new' });

        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('heading', { name: 'User Created Successfully' })).toBeInTheDocument();
        expect(dialog.getByRole('textbox')).toHaveValue('http://localhost/invitation/new');
    });
});
