import type { HttpRequestConfig } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { screen, waitFor, within } from '@testing-library/react';

import { fakeHttp, requestTo } from '@tests/fake-http';
import { props as operator, shared } from '@tests/fixtures/database-server/index/operator';
import { props as viewer } from '@tests/fixtures/database-server/index/default';
import { lastVisit, renderPage } from '@tests/render-page';
import DatabaseServerIndex from '@/pages/database-server/index';

const table = () => within(screen.getByRole('table'));
const openDialog = () => within(screen.getAllByRole('dialog', { hidden: true }).find((element) => element.hasAttribute('open'))!);

/**
 * The JSON endpoints the list reads: each row's connection status, the
 * backup-databases listing, the Adminer session and the restore wizard.
 */
function fakeEndpoints(answers: Record<string, unknown> = {}) {
    return fakeHttp((config: HttpRequestConfig) => {
        const match = Object.keys(answers).find((path) => config.url.includes(path));

        if (match) {
            return { body: answers[match] };
        }

        if (config.url.includes('/connection-status')) {
            return { body: { success: true, message: 'Connection successful' } };
        }

        return { status: 500, body: {} };
    });
}

const render = (props = viewer) => renderPage(DatabaseServerIndex, { props, shared, url: '/database-servers' });

const openActions = async (user: ReturnType<typeof render>['user'], row: number) => {
    await user.click(table().getAllByRole('button', { name: 'Actions' })[row]!);

    return within(screen.getByRole('menu'));
};

describe('database servers index', () => {
    beforeEach(() => {
        fakeEndpoints();
    });

    it('lists the servers with their connection, backups, notifications and job counts', async () => {
        fakeEndpoints({ [`/database-servers/${viewer.servers.data[1]!.id}/connection-status`]: { success: false, message: 'Connection refused' } });
        render();

        const production = viewer.servers.data[1]!;
        expect(table().getByRole('link', { name: 'Production MySQL' })).toHaveAttribute('href', `/database-servers/${production.id}`);
        expect(table().getByText('db.example.com:3306')).toBeInTheDocument();
        expect(table().getByText('The main database')).toBeInTheDocument();
        expect(table().getByText('app, users')).toBeInTheDocument();
        expect(table().getByText('Disabled')).toBeInTheDocument();
        expect(table().getByRole('link', { name: 'View snapshots: 2' })).toHaveAttribute('href', `/snapshots?serverFilter=${production.id}`);
        expect(table().getByRole('link', { name: 'View restores: 1' })).toHaveAttribute('href', `/restores?targetServerFilter=${production.id}`);
        expect(await table().findByRole('img', { name: 'Connection refused' })).toBeInTheDocument();
        expect(await table().findByRole('img', { name: 'Connection successful' })).toBeInTheDocument();
    });

    it('marks a connection whose check failed', async () => {
        fakeHttp(() => ({ status: 500, body: {} }));
        render();

        expect(await table().findAllByRole('img', { name: 'Connection failed' })).toHaveLength(viewer.servers.data.length);
    });

    it('shows the notifications and the agent on hover', async () => {
        const { user } = render();

        await user.hover(table().getByRole('button', { name: 'All events' }));
        expect(screen.getByRole('tooltip')).toHaveTextContent('Selected channels (1)');
        expect(screen.getByRole('tooltip')).toHaveTextContent('Ops mail (Email)');

        await user.hover(table().getByRole('button', { name: 'Agent' }));
        expect(await screen.findByText('Via Edge agent')).toBeInTheDocument();
    });

    it('offers only the actions the member may take', async () => {
        const { user, unmount } = render();
        expect(screen.queryByRole('link', { name: 'Add Server' })).not.toBeInTheDocument();

        let menu = await openActions(user, 1);
        expect(menu.getByRole('link', { name: 'View' })).toBeInTheDocument();
        expect(menu.queryByRole('button', { name: 'Backup now' })).not.toBeInTheDocument();
        expect(menu.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        expect(table().queryByRole('button', { name: 'Backup now' })).not.toBeInTheDocument();
        unmount();

        const operatorView = render(operator);
        expect(screen.getByRole('link', { name: 'Add Server' })).toHaveAttribute('href', '/database-servers/create');

        menu = await openActions(operatorView.user, 0);
        for (const name of ['Browse', 'Backup now', 'Backup selected databases', 'Restore', 'Disable Backup', 'Delete']) {
            expect(menu.getByRole('button', { name })).toBeInTheDocument();
        }
        expect(menu.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', `/database-servers/${operator.servers.data[0]!.id}/edit`);

        await operatorView.user.keyboard('{Escape}');
        menu = await openActions(operatorView.user, 1);
        expect(menu.queryByRole('button', { name: 'Backup selected databases' })).not.toBeInTheDocument();
        expect(menu.queryByRole('button', { name: 'Browse' })).not.toBeInTheDocument();
    });

    it('explains an empty list, differently when filtering', () => {
        const empty = { ...viewer, servers: { ...viewer.servers, data: [] } };

        const { unmount } = render({ ...empty, can: { create: true } });
        expect(screen.getByRole('link', { name: 'Create your first one.' })).toHaveAttribute('href', '/database-servers/create');
        unmount();

        const { unmount: unmountViewer } = render(empty);
        expect(screen.getByText('No database servers yet.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Create your first one.' })).not.toBeInTheDocument();
        unmountViewer();

        render({ ...empty, filters: { ...empty.filters, values: { search: '', dbTypeFilter: 'redis' } } });
        expect(screen.getByText('No database servers found matching your filters.')).toBeInTheDocument();
    });

    it('filters by type through the URL', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = render();

        await user.selectOptions(screen.getAllByRole('combobox', { name: 'Type' })[0]!, 'postgres');

        await vi.waitFor(() =>
            expect(get).toHaveBeenCalledWith(
                '/database-servers',
                expect.objectContaining({ dbTypeFilter: 'postgres' }),
                expect.objectContaining({ only: ['servers', 'filters'] }),
            ),
        );
    });

    it('backs up a whole server, or one of its configurations', async () => {
        const server = operator.servers.data[0]!;
        const { user, visit } = render(operator);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Backup now' }));
        expect(lastVisit(visit)).toEqual({ url: `/database-servers/${server.id}/backups`, method: 'post', data: {} });

        await user.click(table().getAllByRole('button', { name: 'Backup now' })[0]!);
        expect(lastVisit(visit).data).toEqual({ backup_id: server.backups[0]!.id });
    });

    it('turns the backups of a server off', async () => {
        const server = operator.servers.data[0]!;
        const { user, visit } = render(operator);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Disable Backup' }));

        expect(lastVisit(visit)).toEqual({ url: `/database-servers/${server.id}/backup-status`, method: 'put', data: { enabled: false } });
    });

    it('backs up the databases picked in each configuration', async () => {
        const server = operator.servers.data[0]!;
        const [backup] = server.backups;
        fakeEndpoints({
            '/backup-databases': {
                configurations: [
                    { id: backup!.id, label: 'Daily → Local', source: 'history', databases: ['app', 'users'], problem: null, detail: null },
                    { id: 'other', label: 'Weekly → S3', source: 'server', databases: [], problem: 'unlisted', detail: 'Connection refused' },
                ],
            },
        });
        const { user, visit } = render(operator);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Backup selected databases' }));
        const dialog = openDialog();
        expect(await dialog.findByText('The databases could not be listed: Connection refused')).toBeInTheDocument();
        expect(dialog.getByText(/the list shows the databases this configuration has backed up before/)).toBeInTheDocument();

        await user.click(dialog.getByRole('combobox', { name: 'Daily → Local' }));
        await user.click(dialog.getByRole('option', { name: 'users' }));
        await user.click(dialog.getByRole('button', { name: 'Backup now' }));

        expect(lastVisit(visit)).toEqual({
            url: `/database-servers/${server.id}/backups`,
            method: 'post',
            data: { databases: { [backup!.id]: ['users'], other: [] } },
        });
    });

    it('offers to list the databases again when listing them failed', async () => {
        const { user } = render(operator);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Backup selected databases' }));
        const dialog = openDialog();
        expect(await dialog.findByText('The databases could not be listed.')).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Backup now' })).toBeDisabled();

        fakeEndpoints({ '/backup-databases': { configurations: [] } });
        await user.click(dialog.getByRole('button', { name: 'Retry' }));

        await waitFor(() => expect(dialog.getByRole('button', { name: 'Backup now' })).toBeEnabled());
        expect(dialog.queryByText('The databases could not be listed.')).not.toBeInTheDocument();
    });

    it('opens the restore wizard onto a server, or the manual steps for Redis', async () => {
        fakeEndpoints({
            '/restorable-snapshots': {
                data: [],
                links: {},
                meta: { current_page: 1, last_page: 1, links: [], total: 0 },
                target: null,
                servers: [],
                types: [],
            },
        });
        const { user } = render(operator);

        await user.click((await openActions(user, 1)).getByRole('button', { name: 'Restore' }));
        expect(openDialog().getByText('Manual Restore Required')).toBeInTheDocument();
        expect(openDialog().getByRole('link', { name: 'View Backup Snapshots' })).toHaveAttribute(
            'href',
            `/snapshots?serverFilter=${operator.servers.data[1]!.id}`,
        );
        await user.click(openDialog().getAllByRole('button', { name: 'Close' }).at(-1)!);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Restore' }));
        expect(await openDialog().findByText('Restore Database Snapshot')).toBeInTheDocument();
    });

    it('frames Adminer once it points at the server', async () => {
        const server = operator.servers.data[0]!;
        const request = fakeEndpoints({ '/adminer-session': { url: '/adminer' } });
        const { user } = render(operator);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Browse' }));

        expect(await openDialog().findByTitle(server.name)).toHaveAttribute('src', '/adminer');
        const session = requestTo(request, '/adminer-session');
        expect(session.method).toBe('post');
        expect(session.json).toEqual({});
    });

    it('offers to open Adminer again when the session could not be opened', async () => {
        const server = operator.servers.data[0]!;
        const { user } = render(operator);

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Browse' }));
        expect(screen.getByRole('dialog', { name: `Adminer: ${server.name}` })).toBeInTheDocument();
        expect(await openDialog().findByText('Adminer could not be opened.')).toBeInTheDocument();

        fakeEndpoints({ '/adminer-session': { url: '/adminer' } });
        await user.click(openDialog().getByRole('button', { name: 'Retry' }));

        expect(await openDialog().findByTitle(server.name)).toHaveAttribute('src', '/adminer');
    });

    it('confirms a deletion, warning about the snapshots that go with it', async () => {
        const server = { ...operator.servers.data[0]!, deleteSnapshotCount: 2 };
        const { user, visit } = render({ ...operator, servers: { ...operator.servers, data: [server] } });

        await user.click((await openActions(user, 0)).getByRole('button', { name: 'Delete' }));
        const dialog = openDialog();
        expect(dialog.getByText('2 snapshots will also be deleted.')).toBeInTheDocument();

        await user.click(dialog.getByRole('checkbox'));
        await user.click(dialog.getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual({ url: `/database-servers/${server.id}`, method: 'delete', data: { keep_files: true } });
    });
});
