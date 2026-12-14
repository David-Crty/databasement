import type { HttpRequestConfig } from '@inertiajs/core';
import { act, screen, within } from '@testing-library/react';

import { fakeHttp, firstRequest, lastRequest } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import { RestoreWizard, type RestoreWizardRequest } from '@/components/restore/restore-wizard';

const snapshot = (overrides: Record<string, unknown> = {}) => ({
    id: 'snap-1',
    databaseName: 'app_db',
    databaseType: 'postgres',
    serverName: 'Production',
    comment: 'Before the upgrade',
    createdAt: 'Dec 1, 2026, 10:00',
    createdAgo: '1 day ago',
    size: '12 MB',
    preservesPrivileges: false,
    customFormat: true,
    ...overrides,
});

const meta = { current_page: 1, from: 1, last_page: 1, links: [], path: '/restorable-snapshots', per_page: 20, to: 1, total: 1 };

/**
 * The wizard's endpoints, answered from what each test sets.
 */
function fakeEndpoints({ files = [] as { value: string; label: string }[], databases = [] as string[], picker = [snapshot()] } = {}) {
    return fakeHttp((config: HttpRequestConfig) => {
        if (config.url.startsWith('/restorable-snapshots?')) {
            return {
                body: {
                    data: picker,
                    links: {},
                    meta,
                    target: { name: 'Staging', type: 'postgres', typeLabel: 'PostgreSQL' },
                    servers: [{ value: 'server-1', label: 'Production' }],
                    types: [{ value: 'postgres', label: 'PostgreSQL' }],
                },
            };
        }

        if (config.url.startsWith('/restorable-snapshots/')) {
            return { body: { snapshot: snapshot(), targets: [{ value: 'target-1', label: 'Staging  ·  db:5432' }] } };
        }

        if (config.url.startsWith('/restore-ownership-statements')) {
            return { body: { statements: ['ALTER DATABASE "app_db" OWNER TO "webapp"', 'SET ROLE "webapp"'] } };
        }

        return {
            body: { target: { id: 'target-1', name: 'Staging', type: 'postgres', typeLabel: 'PostgreSQL' }, databases, schemaName: 'app_db', files },
        };
    });
}

const open = (request: RestoreWizardRequest, onClose = vi.fn()) => {
    const Host = () => <RestoreWizard request={request} onClose={onClose} />;

    return renderPage(Host, { props: {}, shared: {} });
};

const dialog = () => within(screen.getAllByRole('dialog', { hidden: true }).find((element) => element.hasAttribute('open'))!);

describe('restore wizard', () => {
    it('onto a server: picks a snapshot, then names the database and restores', async () => {
        const request = fakeEndpoints({ databases: ['app_db'] });
        const { user, visit } = open({ mode: 'server', targetServerId: 'target-1' });

        expect(await dialog().findByText('Select a snapshot to restore. Only snapshots from PostgreSQL servers are shown.')).toBeInTheDocument();
        expect(dialog().getByText('Staging')).toBeInTheDocument();
        expect(firstRequest(request).url).toContain('target_server_id=target-1');

        await user.click(dialog().getByRole('button', { name: /app_db/ }));

        const name = await dialog().findByRole('textbox', { name: 'Destination database name' });
        expect(name).toHaveValue('app_db');
        expect(dialog().getByRole('alert')).toHaveTextContent('The database app_db already exists.');
        expect(dialog().getByRole('checkbox', { name: /Parallel restore/ })).toBeInTheDocument();

        await user.clear(name);
        await user.type(name, 'restored_db');
        await user.click(dialog().getByRole('button', { name: 'Restore Database' }));

        expect(lastVisit(visit)).toEqual({
            url: '/restores',
            method: 'post',
            data: {
                snapshot_id: 'snap-1',
                target_server_id: 'target-1',
                schema_name: 'restored_db',
                snapshot_file_id: null,
                options: { force_database: false, owner_user: '', parallel_restore: false },
            },
        });
    });

    it('onto a server: going back drops the snapshot', async () => {
        fakeEndpoints();
        const { user } = open({ mode: 'server', targetServerId: 'target-1' });

        await user.click(await dialog().findByRole('button', { name: /app_db/ }));
        await user.click(await dialog().findByRole('button', { name: 'Back' }));

        expect(await dialog().findByRole('button', { name: /app_db/ })).toBeInTheDocument();
        expect(dialog().queryByRole('button', { name: 'Restore Database' })).not.toBeInTheDocument();
    });

    it('from a snapshot: a single step, choosing the target, previewing the owner SQL', async () => {
        const request = fakeEndpoints();
        const { user } = open({ mode: 'snapshot', snapshotId: 'snap-1' });

        expect(await dialog().findByText('Production · app_db')).toBeInTheDocument();
        expect(dialog().queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
        expect(dialog().queryByText('Select Snapshot')).not.toBeInTheDocument();

        await user.selectOptions(dialog().getByRole('combobox', { name: 'Target Server' }), 'target-1');
        expect(await dialog().findByRole('textbox', { name: 'Destination database name' })).toHaveValue('app_db');
        expect(lastRequest(request).url).toBe('/restore-targets/target-1?snapshot_id=snap-1');

        await user.type(dialog().getByRole('textbox', { name: 'Transfer database ownership to user before restore' }), 'webapp');

        expect(await dialog().findByText(/SET ROLE "webapp"/)).toBeInTheDocument();
    });

    it('offers the copies of a snapshot stored on several volumes', async () => {
        fakeEndpoints({
            files: [
                { value: 'file-a', label: 'Volume A' },
                { value: 'file-b', label: 'Volume B' },
            ],
        });
        const { user, visit } = open({ mode: 'snapshot', snapshotId: 'snap-1' });

        await user.selectOptions(await dialog().findByRole('combobox', { name: 'Target Server' }), 'target-1');
        const copies = await dialog().findByRole('combobox', { name: 'Restore from volume' });
        expect(copies).toHaveValue('file-a');

        await user.selectOptions(copies, 'file-b');
        await user.click(dialog().getByRole('button', { name: 'Restore Database' }));

        expect(lastVisit(visit).data).toEqual(expect.objectContaining({ snapshot_file_id: 'file-b' }));
    });

    it('from scratch: filtering by type forgets the server, and going back starts over', async () => {
        const request = fakeEndpoints();
        const { user } = open({ mode: 'new' });

        await user.selectOptions(await dialog().findByRole('combobox', { name: 'All Servers' }), 'server-1');
        await user.selectOptions(dialog().getByRole('combobox', { name: 'All Types' }), 'postgres');

        await vi.waitFor(() => expect(lastRequest(request).url).toContain('database_type=postgres'));
        expect(lastRequest(request).url).toContain('server_id=&');

        await user.click(dialog().getByRole('button', { name: /app_db/ }));
        expect(await dialog().findByRole('combobox', { name: 'Target Server' })).toBeInTheDocument();

        await user.click(dialog().getByRole('button', { name: 'Back' }));
        expect(await dialog().findByRole('combobox', { name: 'All Types' })).toHaveValue('');
    });

    it('explains an empty picker, differently when filtering', async () => {
        fakeEndpoints({ picker: [] });
        const { user } = open({ mode: 'new' });

        expect(await dialog().findByText('No compatible snapshots found.')).toBeInTheDocument();

        await user.type(dialog().getByRole('textbox', { name: 'Search database...' }), 'zzz');
        expect(await dialog().findByText('No snapshots found matching your filters.')).toBeInTheDocument();
    });

    it('shows what the server rejects and closes once the restore is started', async () => {
        fakeEndpoints();
        const onClose = vi.fn();
        const { user, visit } = open({ mode: 'snapshot', snapshotId: 'snap-1' }, onClose);

        await user.selectOptions(await dialog().findByRole('combobox', { name: 'Target Server' }), 'target-1');
        await dialog().findByRole('textbox', { name: 'Destination database name' });

        visit.mockImplementationOnce((_, options) => options?.onError?.({ schema_name: 'Cannot restore over the application database.' }));
        await user.click(dialog().getByRole('button', { name: 'Restore Database' }));
        expect(dialog().getAllByText('Cannot restore over the application database.').length).toBeGreaterThan(0);
        expect(onClose).not.toHaveBeenCalled();

        visit.mockImplementationOnce((_, options) =>
            options?.onSuccess?.({ flash: { toast: { type: 'error', message: 'Failed to queue restore. Please try again.' } } } as never),
        );
        await user.click(dialog().getByRole('button', { name: 'Restore Database' }));
        expect(onClose).not.toHaveBeenCalled();

        visit.mockImplementationOnce((_, options) => options?.onSuccess?.({ flash: {} } as never));
        await user.click(dialog().getByRole('button', { name: 'Restore Database' }));
        expect(onClose).toHaveBeenCalled();
    });

    it('waits for the chosen target before restoring, keeping a name typed meanwhile', async () => {
        let answer: (() => void) | undefined;
        const request = fakeEndpoints();
        const answered = request.getMockImplementation()!;
        request.mockImplementation((config) =>
            config.url.startsWith('/restore-targets/') ? new Promise((resolve) => (answer = () => resolve(answered(config)))) : answered(config),
        );
        const { user } = open({ mode: 'server', targetServerId: 'target-1' });

        await user.click(await dialog().findByRole('button', { name: /app_db/ }));
        const name = await dialog().findByRole('textbox', { name: 'Destination database name' });
        expect(dialog().getByRole('button', { name: 'Restore Database' })).toBeDisabled();

        await user.type(name, 'safe_copy');
        await act(async () => answer?.());

        expect(name).toHaveValue('safe_copy');
        expect(dialog().getByRole('button', { name: 'Restore Database' })).toBeEnabled();
    });
});
