import { router } from '@inertiajs/react';
import { act, screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/configuration/organizations/default';
import { props as memberProps } from '@tests/fixtures/configuration/organizations/member';
import { lastVisit, lastVisitOptions, renderPage } from '@tests/render-page';
import OrganizationsConfiguration from '@/pages/configuration/organizations';

const [main, other] = props.organizations as [(typeof props.organizations)[number], (typeof props.organizations)[number]];
const render = (overrides: Partial<typeof props> = {}) =>
    renderPage(OrganizationsConfiguration, { props: { ...props, ...overrides }, shared, url: '/configuration/organizations' });
const row = (name: string) => within(within(screen.getByRole('table')).getByText(name).closest('tr')!);

const servers: NonNullable<typeof props.servers> = {
    data: [
        { id: 's1', name: 'Server A', databaseType: 'mysql', organization: 'Org A', latestBackupStatus: 'failed', latestBackupAgo: '2 hours ago' },
        { id: 's2', name: 'Server B', databaseType: 'postgres', organization: 'Org B', latestBackupStatus: 'never', latestBackupAgo: null },
    ],
    links: { first: null, last: null, prev: null, next: null },
    meta: { current_page: 1, from: 1, last_page: 1, links: [], path: '/configuration/organizations', per_page: 10, to: 2, total: 2 },
};

describe('organizations configuration', () => {
    it('lists the organizations, the default one locked', () => {
        render();

        expect(row(main.name).getByText(main.id)).toBeInTheDocument();
        expect(row(main.name).getByRole('button', { name: 'The default organization cannot be edited or deleted.' })).toBeInTheDocument();
        expect(row(main.name).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
        expect(row(other.name).getByRole('button', { name: 'Merge' })).toBeInTheDocument();
    });

    it('creates and renames organizations', async () => {
        const { user, visit } = render();

        await user.click(screen.getByRole('button', { name: 'New Organization' }));
        let dialog = within(screen.getByRole('dialog'));
        await user.type(dialog.getByRole('textbox', { name: 'Name' }), 'Engineering');
        await user.click(dialog.getByRole('button', { name: 'Create' }));
        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({ url: '/configuration/organizations', method: 'post', data: { name: 'Engineering' } }),
        );
        await user.click(dialog.getByRole('button', { name: 'Cancel' }));

        await user.click(row(other.name).getByRole('button', { name: 'Edit' }));
        dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue(other.name);
        await user.click(dialog.getByRole('button', { name: 'Save' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/configuration/organizations/${other.id}`, method: 'put' }));
    });

    it('merges an organization into another one', async () => {
        const { user, visit } = render();

        await user.click(row(other.name).getByRole('button', { name: 'Merge' }));
        const dialog = within(screen.getByRole('dialog'));
        const destination = dialog.getByRole('combobox', { name: 'Destination organization' });
        expect(within(destination).queryByRole('option', { name: other.name })).not.toBeInTheDocument();

        await user.selectOptions(destination, main.id);
        await user.click(dialog.getByRole('button', { name: 'Merge' }));

        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({ url: `/configuration/organizations/${other.id}/merge`, method: 'post', data: { destination_id: main.id } }),
        );
    });

    it('deletes an organization, keeping the files when asked', async () => {
        const { user, visit } = render();

        await user.click(row(other.name).getByRole('button', { name: 'Delete' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText(/will be permanently deleted/)).toBeInTheDocument();
        await user.click(dialog.getByRole('checkbox'));
        await user.click(dialog.getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual({ url: `/configuration/organizations/${other.id}`, method: 'delete', data: { keep_files: true } });
    });

    it('loads the servers across organizations when the dialog opens, and searches them', async () => {
        const { user, visit } = render({ servers });

        await user.click(screen.getByRole('button', { name: 'Servers across organizations' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/configuration/organizations', method: 'get', data: {} }));
        act(() => lastVisitOptions(visit).onFinish?.({} as never));

        const dialog = within(await screen.findByRole('dialog'));
        const serverA = within(dialog.getByText('Server A').closest('tr')!);
        expect(serverA.getByText('Failed')).toBeInTheDocument();
        expect(serverA.getByText('2 hours ago')).toBeInTheDocument();
        expect(within(dialog.getByText('Server B').closest('tr')!).getByText('Never run')).toBeInTheDocument();

        await user.type(dialog.getByRole('textbox', { name: 'Search...' }), 'Org B');
        await vi.waitFor(() => expect(lastVisit(visit).data).toEqual({ server_search: 'Org B' }));

        await user.click(serverA.getByRole('button', { name: 'Open in its organization' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/configuration/organizations/servers/s1/visit', method: 'post' }));
    });

    it('offers to retry when the servers could not be loaded', async () => {
        const { user, visit } = render({ servers: null });

        await user.click(screen.getByRole('button', { name: 'Servers across organizations' }));
        act(() => lastVisitOptions(visit).onFinish?.({} as never));

        const dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByText('The servers could not be loaded.')).toBeInTheDocument();
        visit.mockClear();
        await user.click(dialog.getByRole('button', { name: 'Retry' }));
        expect(visit).toHaveBeenCalledOnce();
        expect(dialog.queryByText('The servers could not be loaded.')).not.toBeInTheDocument();
    });

    it('explains an empty search', async () => {
        const { user, visit } = render({ servers: { ...servers, data: [] } });

        await user.click(screen.getByRole('button', { name: 'Servers across organizations' }));
        act(() => lastVisitOptions(visit).onFinish?.({} as never));

        const dialog = within(await screen.findByRole('dialog'));
        expect(await dialog.findByText('No database servers yet.')).toBeInTheDocument();
        await user.type(dialog.getByRole('textbox', { name: 'Search...' }), 'x');
        expect(dialog.getByText('No database servers found matching your search.')).toBeInTheDocument();
    });

    it('shows a member their organizations, read-only', () => {
        renderPage(OrganizationsConfiguration, { props: memberProps, shared, url: '/configuration/organizations' });

        expect(screen.queryByRole('button', { name: 'New Organization' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Servers across organizations' })).not.toBeInTheDocument();
        expect(router.visit).not.toHaveBeenCalled();
    });
});
