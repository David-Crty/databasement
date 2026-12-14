import { router } from '@inertiajs/react';
import { screen, within } from '@testing-library/react';

import { props as operator, shared } from '@tests/fixtures/database-server/show/operator';
import { props as viewer } from '@tests/fixtures/database-server/show/default';
import { lastVisit, renderPage } from '@tests/render-page';
import type { LatestJob } from '@/components/latest-jobs';
import DatabaseServerShow, { type Props } from '@/pages/database-server/show';

const openDialog = () => within(screen.getAllByRole('dialog', { hidden: true }).find((element) => element.hasAttribute('open'))!);

const render = (props: Props = viewer) => renderPage(DatabaseServerShow, { props, shared, url: `/database-servers/${props.server.id}` });

const job = (overrides: Partial<LatestJob> = {}): LatestJob => ({
    id: 'job-1',
    kind: 'backup',
    server: { id: viewer.server.id, name: viewer.server.name },
    databaseType: 'mysql',
    databaseName: 'my_app_db',
    status: 'completed',
    createdAgo: '2m ago',
    ...overrides,
});

describe('database server page', () => {
    it('shows the server, its connection and backups, never its password', () => {
        render();

        expect(screen.getByRole('heading', { name: 'Prod MySQL' })).toBeInTheDocument();
        expect(screen.getByText('The main database')).toBeInTheDocument();
        expect(screen.getByText('db.example.com')).toBeInTheDocument();
        expect(screen.getByText(':3307')).toBeInTheDocument();
        expect(screen.getByText('dbuser')).toBeInTheDocument();
        expect(screen.getByText('••••••••')).toBeInTheDocument();
        expect(screen.getByText('--single-transaction')).toBeInTheDocument();
        expect(screen.getByText('Backups enabled (1 config)')).toBeInTheDocument();
        expect(screen.getByText('my_app_db')).toBeInTheDocument();
        expect(screen.getByText('the last 7 days')).toBeInTheDocument();
        expect(screen.getByText('Every day at 2:00am (Daily)')).toBeInTheDocument();
        expect(screen.getByText('3 KB')).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: /Click to view all/ })[0]).toHaveAttribute('href', `/snapshots?serverFilter=${viewer.server.id}`);
        expect(screen.getByText('No channels configured')).toBeInTheDocument();
    });

    it('checks the connection after the page has loaded', () => {
        const { unmount } = render();
        expect(screen.getByTitle('Checking connection')).toBeInTheDocument();
        unmount();

        render({ ...viewer, connection: { success: false, message: 'Connection refused' } });
        expect(screen.getByRole('img', { name: 'Connection refused' })).toBeInTheDocument();
    });

    it('offers only the actions the member may take', () => {
        const { unmount } = render();
        for (const name of ['Browse', 'Backup now', 'Restore', 'Delete']) {
            expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
        }
        expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
        unmount();

        render(operator);
        for (const name of ['Browse', 'Backup now', 'Restore', 'Delete']) {
            expect(screen.getByRole('button', { name })).toBeInTheDocument();
        }
        expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', `/database-servers/${operator.server.id}/edit`);
        expect(screen.getByText('Custom (pg_restore)')).toBeInTheDocument();
    });

    it('backs the server up now', async () => {
        const { user, visit } = render(operator);

        await user.click(screen.getByRole('button', { name: 'Backup now' }));

        expect(lastVisit(visit)).toEqual({ url: `/database-servers/${operator.server.id}/backups`, method: 'post', data: {} });
    });

    it('confirms a deletion, offering to keep the files of its snapshots', async () => {
        const { user, visit } = render({ ...operator, stats: { ...operator.stats, deleteSnapshotCount: 4 } });

        await user.click(screen.getByRole('button', { name: 'Delete' }));
        expect(openDialog().getByText('4 snapshots will also be deleted.')).toBeInTheDocument();
        await user.click(openDialog().getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual({ url: `/database-servers/${operator.server.id}`, method: 'delete', data: { keep_files: false } });
    });

    it('explains restoring a Redis server by hand', async () => {
        const { user } = render({ ...operator, server: { ...operator.server, type: 'redis', typeLabel: 'Redis / Valkey' } });

        await user.click(screen.getByRole('button', { name: 'Restore' }));

        expect(openDialog().getByText('Manual Restore Required')).toBeInTheDocument();
    });

    it('invites to add a backup configuration when there is none', () => {
        const { unmount } = render({ ...viewer, server: { ...viewer.server, backups: [] } });
        expect(screen.getByText('No backup configurations')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Add a backup configuration' })).not.toBeInTheDocument();
        unmount();

        render({ ...operator, server: { ...operator.server, backups: [] } });
        expect(screen.getByRole('link', { name: 'Add a backup configuration' })).toHaveAttribute(
            'href',
            `/database-servers/${operator.server.id}/edit`,
        );
    });

    it("shows the server's agent and the channels notified", () => {
        render({
            ...viewer,
            server: { ...viewer.server, agent: { name: 'Edge agent', online: false, status: 'offline', lastHeartbeatAgo: '5 minutes ago' } },
            notifications: {
                trigger: 'all',
                label: 'All events',
                selection: 'all',
                channels: [{ name: 'Ops mail', type: 'email', typeLabel: 'Email' }],
            },
        });

        expect(screen.getByText('Agent: Edge agent')).toBeInTheDocument();
        expect(screen.getByText('Last heartbeat 5 minutes ago')).toBeInTheDocument();
        expect(screen.getByText('Ops mail')).toBeInTheDocument();
    });

    it('lists the latest jobs once loaded, filtered by status', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user, unmount } = render();
        expect(screen.queryByText('Latest Jobs')).not.toBeInTheDocument();
        unmount();

        render({ ...viewer, latestJobs: [job(), job({ id: 'job-2', kind: 'restore', databaseName: 'restored_db', status: 'failed' })] });
        expect(screen.getByText('Latest Jobs')).toBeInTheDocument();
        expect(screen.getAllByText('restored_db')[0]).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /View all restores/ })).toHaveAttribute('href', `/restores?targetServerFilter=${viewer.server.id}`);

        await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'failed');

        expect(get).toHaveBeenCalledWith(
            `/database-servers/${viewer.server.id}`,
            { jobStatus: 'failed' },
            expect.objectContaining({ only: ['latestJobs', 'jobFilters'] }),
        );
    });

    it('says when no job matches the status', () => {
        render({ ...viewer, latestJobs: [], jobFilters: { ...viewer.jobFilters, status: 'failed' } });

        expect(screen.getByText('No jobs with this status.')).toBeInTheDocument();
    });
});
