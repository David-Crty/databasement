import { router } from '@inertiajs/react';
import { screen, within } from '@testing-library/react';

import { props as viewer, shared } from '@tests/fixtures/restore/index/default';
import { props as operator } from '@tests/fixtures/restore/index/operator';
import { fakeHttp, firstRequest } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import RestoreIndex, { type Props } from '@/pages/restore/index';

const render = (props: Props = operator) => renderPage(RestoreIndex, { props, shared, url: '/restores' });
const table = () => within(screen.getByRole('table'));
const dialog = () => within(screen.getAllByRole('dialog', { hidden: true }).find((element) => element.hasAttribute('open'))!);

describe('restores index', () => {
    it('lists the restores, source to target, without the actions a viewer may not take', () => {
        render(viewer);
        const restore = viewer.restores.data[0]!;

        expect(table().getByText('visible_schema')).toBeInTheDocument();
        expect(table().getByRole('link', { name: 'Staging' })).toHaveAttribute('href', `/database-servers/${restore.target.server!.id}`);
        expect(table().getByRole('link', { name: 'View snapshot' })).toHaveAttribute('href', `/snapshots?search=${restore.source!.snapshotId}`);
        expect(table().getByText(`#${restore.id.slice(-7)}`)).toBeInTheDocument();
        expect(table().getByText('system')).toBeInTheDocument();

        expect(screen.queryByRole('button', { name: 'New Restore' })).not.toBeInTheDocument();
        expect(table().queryByRole('button', { name: 'Re-run' })).not.toBeInTheDocument();
        expect(table().queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        expect(table().getByRole('button', { name: 'View Logs' })).toBeEnabled();
    });

    it('explains an empty list, differently when filtering', () => {
        const empty = { ...viewer, restores: { ...viewer.restores, data: [] } };
        const { unmount } = render(empty);
        expect(screen.getByText('No restores yet')).toBeInTheDocument();
        unmount();

        render({ ...empty, filters: { ...empty.filters, values: { ...empty.filters.values, statusFilter: 'failed' } } });
        expect(screen.getByText('No restores match your filters')).toBeInTheDocument();
    });

    it('shows the full id on hover', async () => {
        const { user } = render(viewer);
        const restore = viewer.restores.data[0]!;

        await user.hover(table().getByText(`#${restore.id.slice(-7)}`));

        expect(screen.getByRole('tooltip')).toHaveTextContent(restore.id);
    });

    it('filters, clears the filters and sorts through the URL', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = render({ ...viewer, filters: { ...viewer.filters, values: { ...viewer.filters.values, dbTypeFilter: 'mysql' } } });

        await user.click(screen.getByRole('button', { name: 'Filters' }));
        await user.selectOptions(screen.getAllByRole('combobox', { name: 'Status' }).at(-1)!, 'failed');
        await vi.waitFor(() =>
            expect(get).toHaveBeenCalledWith(
                '/restores',
                expect.objectContaining({ statusFilter: 'failed', dbTypeFilter: 'mysql' }),
                expect.anything(),
            ),
        );

        await user.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!);
        await vi.waitFor(() => expect(get).toHaveBeenLastCalledWith('/restores', { sort: 'created_at', direction: 'desc' }, expect.anything()));

        await user.click(screen.getByRole('button', { name: /^Created/ }));
        expect(get).toHaveBeenLastCalledWith('/restores', expect.objectContaining({ sort: 'created_at', direction: 'asc' }), expect.anything());
    });

    it('links a scheduled run to its scheduled restore', () => {
        render();

        expect(table().getByRole('link', { name: 'Nightly staging refresh' })).toHaveAttribute(
            'href',
            '/scheduled-restores?search=Nightly+staging+refresh',
        );
    });

    it('starts a new restore with the snapshot picker', async () => {
        const request = fakeHttp(() => ({
            body: { data: [], links: {}, meta: { ...viewer.restores.meta, total: 0 }, target: null, servers: [], types: [] },
        }));
        const { user } = render();

        await user.click(screen.getByRole('button', { name: 'New Restore' }));

        expect(await dialog().findByText('No compatible snapshots found.')).toBeInTheDocument();
        expect(firstRequest(request).url).toMatch(/^\/restorable-snapshots\?/);
    });

    it('runs a restore again from where it went', async () => {
        const restore = operator.restores.data[0]!;
        fakeHttp((config) =>
            config.url.startsWith('/restorable-snapshots/')
                ? {
                      body: {
                          snapshot: {
                              id: restore.rerun!.snapshotId,
                              databaseName: 'app',
                              databaseType: 'mysql',
                              serverName: 'Source',
                              comment: null,
                              createdAt: 'Dec 1',
                              createdAgo: null,
                              size: '1 KB',
                              preservesPrivileges: false,
                              customFormat: false,
                          },
                          targets: [{ value: restore.rerun!.targetServerId, label: 'Target' }],
                      },
                  }
                : {
                      body: {
                          target: { id: restore.rerun!.targetServerId, name: 'Target', type: 'mysql', typeLabel: 'MySQL' },
                          databases: [],
                          schemaName: 'app',
                          files: [],
                      },
                  },
        );
        const { user } = render();

        await user.click(table().getByRole('button', { name: 'Re-run' }));

        expect(await dialog().findByRole('textbox', { name: 'Destination database name' })).toHaveValue('previous_schema');
        expect(dialog().getByRole('checkbox', { name: /Drop and recreate/ })).toBeChecked();
        expect(dialog().getByRole('combobox', { name: 'Target Server' })).toHaveValue(restore.rerun!.targetServerId);
    });

    it('confirms deleting a restore record', async () => {
        const { user, visit } = render();

        await user.click(table().getByRole('button', { name: 'Delete' }));
        await user.click(dialog().getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/restores/${operator.restores.data[0]!.id}`, method: 'delete' }));
    });

    it('warns that cancelling a restore may leave its target unusable', async () => {
        const { user, visit } = render();
        const restore = operator.restores.data[0]!;

        await user.click(table().getByRole('button', { name: 'Cancel' }));
        expect(dialog().getByText(`The target database may be left unusable: ${restore.restoreTarget}`)).toBeInTheDocument();

        await user.click(dialog().getByRole('button', { name: 'Cancel job' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/backup-jobs/${restore.job.id}/cancellation`, method: 'post' }));
    });
});
