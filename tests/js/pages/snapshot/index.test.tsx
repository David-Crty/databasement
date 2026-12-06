import { router } from '@inertiajs/react';
import { act, screen, within } from '@testing-library/react';

import { props as viewer, shared } from '@tests/fixtures/snapshot/index/default';
import { props as operator } from '@tests/fixtures/snapshot/index/operator';
import { fakeHttp, firstRequest, lastRequest } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import SnapshotIndex, { type Props } from '@/pages/snapshot/index';

const render = (props: Props = operator, url = '/snapshots') => renderPage(SnapshotIndex, { props, shared, url });
const row = (databaseName: string) => within(screen.getByText(databaseName).closest('tr')!);
const dialog = () => within(screen.getAllByRole('dialog', { hidden: true }).find((element) => element.hasAttribute('open'))!);

describe('snapshots index', () => {
    it('lists the snapshots with their state, without the actions a viewer may not take', () => {
        render(viewer);

        expect(row('visible_db').getByText('Completed')).toBeInTheDocument();
        expect(row('visible_db').getByText('Before the upgrade')).toBeInTheDocument();
        expect(row('visible_db').getByRole('button', { name: 'Locked' })).toBeDisabled();
        expect(row('running_db').getByText('Running')).toBeInTheDocument();
        expect(row('missing_db').getByText('File missing')).toBeInTheDocument();
        expect(row('visible_db').getByRole('link', { name: /Production/ })).toHaveAttribute(
            'href',
            `/database-servers/${viewer.snapshots.data[0]!.server.id}`,
        );

        const table = within(screen.getByRole('table'));
        expect(table.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        expect(table.queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument();
        expect(table.queryByRole('checkbox')).not.toBeInTheDocument();
        expect(table.queryByRole('button', { name: 'Add comment' })).not.toBeInTheDocument();
    });

    it('expands a long comment for a read-only user', async () => {
        const { user } = render(viewer);

        const comment = row('visible_db').getByRole('button', { name: 'Before the upgrade' });
        await user.click(comment);

        expect(comment).toHaveAttribute('aria-expanded', 'true');
    });

    it('explains an empty list, differently when filtering', () => {
        const empty = { ...viewer, snapshots: { ...viewer.snapshots, data: [] } };
        const { unmount } = render(empty);
        expect(screen.getByText('No snapshots yet')).toBeInTheDocument();
        unmount();

        render({ ...empty, filters: { ...empty.filters, values: { ...empty.filters.values, flagFilter: 'locked' } } });
        expect(screen.getByText('No snapshots match your filters')).toBeInTheDocument();
    });

    it('reports a linked job that does not exist', () => {
        render({ ...viewer, linkedJob: { id: null, error: 'Job not found: abc' } });

        expect(screen.getByRole('alert')).toHaveTextContent('Job not found: abc');
    });

    it('filters through the URL', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = render();

        await user.selectOptions(screen.getAllByRole('combobox', { name: 'Show' })[0]!, 'locked');

        await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/snapshots', expect.objectContaining({ flagFilter: 'locked' }), expect.anything()));
    });

    it('downloads a single copy with a plain link, and offers the copies of a snapshot on several volumes', async () => {
        const { user } = render();
        const multi = operator.snapshots.data[0]!;

        await user.click(row('multi_db').getByRole('button', { name: 'Download' }));

        const links = dialog().getAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0]).toHaveTextContent('Primary Local');
        expect(links[0]).toHaveAttribute('href', `/snapshots/${multi.id}/download?file=${multi.downloads[0]!.fileId}`);
    });

    it('confirms deleting a snapshot, offering to keep its files', async () => {
        const { user, visit } = render();
        const multi = operator.snapshots.data[0]!;

        await user.click(row('multi_db').getByRole('button', { name: 'Delete' }));
        await user.click(dialog().getByRole('checkbox'));
        await user.click(dialog().getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual({ url: `/snapshots/${multi.id}`, method: 'delete', data: { keep_files: true } });
    });

    it('shows a disabled delete button on a locked snapshot', () => {
        render();

        expect(row('kept_db').getAllByRole('button', { name: 'Delete' })[0]).toBeDisabled();
    });

    it('deletes the ticked snapshots after counting what is skipped', async () => {
        const request = fakeHttp(() => ({ body: { selected: 2, deletable: 1, skipped: 1 } }));
        const { user, visit } = render();
        const [multi, queued] = operator.snapshots.data;

        await user.click(row('multi_db').getByRole('checkbox', { name: 'Select' }));
        await user.click(row('queued_db').getByRole('checkbox', { name: 'Select' }));
        const bar = within(screen.getByText('2 snapshots selected.').parentElement!);

        await user.click(bar.getByRole('button', { name: 'Delete' }));

        expect(await screen.findByText('1 locked or in-progress snapshot will be skipped.')).toBeInTheDocument();
        expect(firstRequest(request).url).toMatch(/^\/snapshot-deletions\/create\?/);
        expect(firstRequest(request).url).toContain(queued!.id);
        expect(dialog().getByText('Are you sure you want to delete 1 snapshot? Its backup files will be permanently removed.')).toBeInTheDocument();

        await user.click(dialog().getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual({ url: '/snapshot-deletions', method: 'post', data: { ids: [multi!.id, queued!.id], keep_files: false } });
    });

    it('deletes the selection it counted, not one changed while counting', async () => {
        let answer: (() => void) | undefined;
        const request = fakeHttp(() => ({ body: { selected: 1, deletable: 1, skipped: 0 } }));
        const answered = request.getMockImplementation()!;
        request.mockImplementation((config) => new Promise((resolve) => (answer = () => resolve(answered(config)))));
        const { user, visit } = render();
        const [multi] = operator.snapshots.data;

        await user.click(row('multi_db').getByRole('checkbox', { name: 'Select' }));
        await user.click(within(screen.getByText('1 snapshot selected.').parentElement!).getByRole('button', { name: 'Delete' }));
        await user.click(row('queued_db').getByRole('checkbox', { name: 'Select' }));
        await act(async () => answer?.());

        await user.click(await dialog().findByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit).data).toEqual({ ids: [multi!.id], keep_files: false });
    });

    it('extends the selection to every matching snapshot', async () => {
        fakeHttp(() => ({ body: { selected: 40, deletable: 40, skipped: 0 } }));
        const { user, visit } = render({ ...operator, snapshots: { ...operator.snapshots, meta: { ...operator.snapshots.meta, total: 40 } } });

        await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
        await user.click(screen.getByRole('button', { name: 'Select all 40 matching snapshots' }));
        const bar = within(screen.getByText('All 40 matching snapshots are selected.').parentElement!);

        await user.click(bar.getByRole('button', { name: 'Delete' }));
        await screen.findByText('Are you sure you want to delete 40 snapshots? Their backup files will be permanently removed.');
        await user.click(dialog().getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit).data).toEqual(expect.objectContaining({ all_matching: 1, keep_files: false }));
        expect(lastVisit(visit).data).not.toHaveProperty('ids');
    });

    it('edits a comment in place and stops refreshing meanwhile', async () => {
        const poll = { start: vi.fn(), stop: vi.fn(), destroy: vi.fn() };
        vi.spyOn(router, 'poll').mockReturnValue(poll as unknown as ReturnType<typeof router.poll>);
        const { user, visit } = render();
        const multi = operator.snapshots.data[0]!;

        await user.click(row('multi_db').getByRole('button', { name: 'Add comment' }));
        expect(poll.stop).toHaveBeenCalled();

        await user.type(screen.getByRole('textbox', { name: 'Comment' }), 'Before the upgrade{Control>}{Enter}{/Control}');

        expect(lastVisit(visit)).toEqual({ url: `/snapshots/${multi.id}/comment`, method: 'put', data: { comment: 'Before the upgrade' } });

        await user.type(screen.getByRole('textbox', { name: 'Comment' }), '{Escape}');
        expect(screen.queryByRole('textbox', { name: 'Comment' })).not.toBeInTheDocument();
        expect(poll.start).toHaveBeenCalled();
    });

    it('locks and unlocks a snapshot', async () => {
        const { user, visit } = render();
        const [multi, , kept] = operator.snapshots.data;

        await user.click(row('multi_db').getByRole('button', { name: 'Lock' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/snapshots/${multi!.id}/lock`, method: 'post' }));

        await user.click(row('kept_db').getByRole('button', { name: 'Locked' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/snapshots/${kept!.id}/lock`, method: 'delete' }));
    });

    it('cancels a backup in progress after saying what it leaves behind', async () => {
        const { user, visit } = render();
        const queued = operator.snapshots.data[1]!;

        await user.click(row('queued_db').getByRole('button', { name: 'Cancel' }));
        expect(dialog().getByText(/The source database is not affected/)).toBeInTheDocument();
        await user.click(dialog().getByRole('button', { name: 'Cancel job' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/backup-jobs/${queued.job.id}/cancellation`, method: 'post' }));
    });

    it('opens the restore wizard on a snapshot', async () => {
        const request = fakeHttp(() => ({
            body: {
                snapshot: {
                    id: 'x',
                    databaseName: 'multi_db',
                    databaseType: 'postgres',
                    serverName: 'Multi Server',
                    comment: null,
                    createdAt: null,
                    createdAgo: null,
                    size: '2 KB',
                    preservesPrivileges: false,
                    customFormat: false,
                },
                targets: [],
            },
        }));
        const { user } = render();
        const multi = operator.snapshots.data[0]!;

        await user.click(row('multi_db').getByRole('button', { name: 'Restore' }));

        expect(await dialog().findByText('Multi Server · multi_db')).toBeInTheDocument();
        expect(firstRequest(request).url).toBe(`/restorable-snapshots/${multi.id}`);
    });

    it('opens the logs of a job, and of the job a notification links to', async () => {
        const request = fakeHttp(() => ({ status: 404, body: {} }));
        const { user, replace } = render({ ...operator, linkedJob: { id: 'linked-job', error: null } }, '/snapshots?job=linked-job&search=app');

        expect(await dialog().findByText('Job not found: linked-job')).toBeInTheDocument();
        await user.click(dialog().getAllByRole('button', { name: 'Close' })[0]!);
        expect(replace).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/snapshots?search=app', preserveState: true }));

        const jobId = operator.snapshots.data[0]!.job.id;
        await user.click(row('multi_db').getByRole('button', { name: 'View Logs' }));
        expect(lastRequest(request)).toEqual({ method: 'get', url: `/backup-jobs/${jobId}`, json: undefined });
        expect(replace).toHaveBeenLastCalledWith(expect.objectContaining({ url: `/snapshots?job=${jobId}&search=app` }));
    });
});
