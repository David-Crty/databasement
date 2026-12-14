import { router } from '@inertiajs/react';
import { screen, waitFor, within } from '@testing-library/react';

import { props as loaded, shared } from '@tests/fixtures/dashboard/index/default';
import { props as empty } from '@tests/fixtures/dashboard/index/empty';
import { fakeHttp, lastRequest } from '@tests/fake-http';
import { renderPage } from '@tests/render-page';
import Dashboard, { type Props } from '@/pages/dashboard/index';

vi.mock('chart.js/auto', () => ({
    default: class {
        destroy() {}
    },
}));

const render = (props: Props = loaded, url = '/dashboard') => renderPage(Dashboard, { props, shared, url });
const card = (title: string) => within(screen.getByText(title).closest('.card') as HTMLElement);

describe('dashboard', () => {
    it('shows a skeleton for each card until its deferred props arrive', () => {
        const { container } = render({ filters: loaded.filters, statusOptions: loaded.statusOptions });

        expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
        expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(7);
        expect(screen.queryByText('Latest Jobs')).not.toBeInTheDocument();
    });

    it('shows the stat cards', () => {
        render({ ...loaded, snapshots: { total: 1200, totalLabel: '1,200', verified: 3, missing: 2 } });

        expect(card('Total Storage').getByText('4 MB')).toBeInTheDocument();
        expect(screen.getByText('1,200')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /2 missing/ })).toHaveAttribute('href', '/snapshots?flagFilter=missing');
        expect(card('Success Rate (30d)').getByText(/66\.7%/)).toBeInTheDocument();
        expect(card('Success Rate (30d)').getByText('1 running')).toBeInTheDocument();
    });

    it('says whether every snapshot was verified', () => {
        const { unmount } = render({ ...loaded, snapshots: { total: 2, totalLabel: '2', verified: 2, missing: 0 } });
        expect(screen.getByText('All verified')).toBeInTheDocument();
        unmount();

        render({ ...loaded, snapshots: { total: 3, totalLabel: '3', verified: 1, missing: 0 } });
        expect(screen.getByText('1/3')).toBeInTheDocument();
    });

    it('draws the charts', () => {
        render();

        expect(screen.getByRole('img', { name: 'Jobs Activity' })).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Storage by Volume' })).toBeInTheDocument();
        expect(screen.getByText('Last 14 days')).toBeInTheDocument();
    });

    it('lists the latest jobs, linking to their server and to the full lists', () => {
        render();
        const jobs = card('Latest Jobs');
        const backup = loaded.latestJobs![0]!;

        expect(jobs.getAllByRole('listitem')).toHaveLength(loaded.latestJobs!.length);
        expect(jobs.getAllByRole('link', { name: 'Production' })[0]).toHaveAttribute('href', `/database-servers/${backup.server!.id}`);
        expect(jobs.getByRole('link', { name: 'Staging' })).toBeInTheDocument();
        expect(jobs.getAllByText('Restore')).not.toHaveLength(0);
        expect(jobs.getByRole('link', { name: 'View all snapshots' })).toHaveAttribute('href', '/snapshots');
        expect(jobs.getByRole('link', { name: 'View all restores' })).toHaveAttribute('href', '/restores');
    });

    it('filters the latest jobs on a status, showing the status of the jobs listed', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user, unmount } = render();
        const status = () => card('Latest Jobs').getByRole('combobox', { name: 'Status' });

        await user.selectOptions(status(), 'failed');
        expect(get).toHaveBeenLastCalledWith('/dashboard', { status: 'failed' }, expect.objectContaining({ only: ['latestJobs', 'filters'] }));
        expect(status()).toHaveValue('all');
        unmount();

        render({ ...loaded, filters: { status: 'failed' } });
        expect(status()).toHaveValue('failed');

        await user.selectOptions(status(), 'all');
        expect(get).toHaveBeenLastCalledWith('/dashboard', {}, expect.anything());
    });

    it('explains an empty dashboard, differently when the jobs are filtered', () => {
        const { unmount } = render(empty);

        expect(card('Latest Jobs').getByText('No jobs yet.')).toBeInTheDocument();
        expect(card('Jobs Status').getByText('No jobs yet.')).toBeInTheDocument();
        expect(card('Jobs Status').getByText('0 jobs in the last 30 days')).toBeInTheDocument();
        expect(screen.getByText('No storage used yet')).toBeInTheDocument();
        expect(screen.queryByText('All verified')).not.toBeInTheDocument();
        unmount();

        render({ ...empty, filters: { status: 'failed' } });
        expect(screen.getByText('No jobs with this status.')).toBeInTheDocument();
    });

    it('describes a job of the status grid on hover, and opens its logs on click', async () => {
        const request = fakeHttp(() => ({ status: 404, body: { message: 'Not found' } }));
        const { user } = render();
        const grid = card('Jobs Status');
        const restore = loaded.jobStatusGrid!.find((job) => job.kind === 'restore')!;

        expect(grid.getByText(`${loaded.jobStatusGrid!.length} jobs in the last 30 days`)).toBeInTheDocument();

        const square = grid.getByRole('button', { name: 'Staging | app | Restore | Pending' });
        await user.hover(square);
        expect(screen.getByRole('tooltip')).toHaveTextContent(`Staging | appRestore | Pending${restore.createdAgo} | ${restore.createdAt}`);

        await user.unhover(square);
        await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());

        await user.click(square);
        expect(lastRequest(request).url).toContain(`/backup-jobs/${restore.id}`);
        expect(await screen.findByText(`Job not found: ${restore.id}`)).toBeInTheDocument();

        await user.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
        expect(screen.queryByText(`Job not found: ${restore.id}`)).not.toBeInTheDocument();
    });

    it('opens the logs of a latest job', async () => {
        const request = fakeHttp(() => ({ status: 404, body: { message: 'Not found' } }));
        const { user } = render();

        await user.click(card('Latest Jobs').getAllByRole('button', { name: 'View Logs' })[0]!);

        expect(lastRequest(request).url).toContain(`/backup-jobs/${loaded.latestJobs![0]!.id}`);
    });

    it('polls the cards that change', () => {
        const poll = vi.spyOn(router, 'poll');
        render();

        expect(poll).toHaveBeenCalledWith(
            10000,
            expect.objectContaining({ only: ['snapshots', 'storage', 'successRate', 'latestJobs', 'jobStatusGrid'] }),
            expect.anything(),
        );
    });
});
