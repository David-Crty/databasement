import { act, screen, within } from '@testing-library/react';

import { fakeHttp, firstRequest, sentRequests } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import { JobLogsModal, type JobLogs } from '@/components/job-logs-modal';

const job = (overrides: Partial<JobLogs> = {}): JobLogs => ({
    id: 'job-1',
    status: 'completed',
    kind: 'backup',
    snapshotId: 'snap-1',
    databaseType: 'mysql',
    title: 'Production / app',
    restoreTarget: null,
    otherOrganization: null,
    heartbeat: null,
    missingFile: null,
    compression: { value: 'gzip', label: 'Gzip' },
    volumes: [{ type: 's3', label: 'Amazon S3' }],
    agentName: 'edge-agent',
    metadata: '{\n    "dump_format": "plain"\n}',
    startedAt: 'Dec 1, 2026, 10:00',
    duration: '12s',
    triggeredBy: 'Alice',
    logs: [
        {
            time: '10:00:00',
            date: 'Dec 01',
            level: 'info',
            state: 'info',
            running: false,
            command: null,
            message: 'Dump started',
            output: [],
            exitCode: null,
            duration: null,
            context: null,
        },
        {
            time: '10:00:01',
            date: 'Dec 01',
            level: 'command',
            state: 'error',
            running: false,
            command: 'mysqldump app',
            message: null,
            output: [
                { text: 'first line', truncated: false },
                { text: '[... 3 lines omitted ...]', truncated: true },
            ],
            exitCode: 2,
            duration: '1s',
            context: null,
        },
    ],
    can: { cancel: false },
    ...overrides,
});

const open = (jobId: string | null = 'job-1', onClose = vi.fn()) => {
    const Host = () => <JobLogsModal jobId={jobId} onClose={onClose} />;

    return renderPage(Host, { props: {}, shared: {} });
};

const openDialogs = () => screen.getAllByRole('dialog', { hidden: true }).filter((element) => element.hasAttribute('open'));
const dialog = () => within(openDialogs()[0]!);
/** The confirmation opened from inside the logs modal. */
const innermostDialog = () => within(openDialogs().at(-1)!);

describe('job logs modal', () => {
    it('reads the job it is opened on and shows its logs', async () => {
        const request = fakeHttp(() => ({ body: job() }));
        const { user } = open();

        expect(await dialog().findByText('Production / app')).toBeInTheDocument();
        expect(firstRequest(request).url).toBe('/backup-jobs/job-1');
        expect(dialog().getByText('Completed')).toBeInTheDocument();
        expect(dialog().getByText('Agent: edge-agent', { normalizer: (text) => text.replace(/\s+/g, ' ').trim() })).toBeInTheDocument();
        expect(dialog().getByText('Dump started')).toBeInTheDocument();
        expect(dialog().getByText('Exit code:')).toBeInTheDocument();
        expect(dialog().getByText('[... 3 lines omitted ...]')).toHaveClass('text-warning');

        await user.click(dialog().getByRole('button', { name: 'Metadata' }));
        expect(dialog().getByText(/"dump_format": "plain"/)).toBeInTheDocument();
    });

    it('warns about a job of another organization, a missing file and a stale command', async () => {
        fakeHttp(() => ({
            body: job({
                status: 'running',
                otherOrganization: 'OtherOrg',
                missingFile: { lastVerifiedAt: 'Dec 1', lastVerifiedAgo: '1 day ago' },
                heartbeat: { ageSeconds: 300, warningSeconds: 120, retryMinutes: 10 },
            }),
        }));
        open();

        expect(await dialog().findByText('OtherOrg')).toBeInTheDocument();
        expect(dialog().getByText('Backup file is missing from volume', { exact: false })).toBeInTheDocument();
        expect(dialog().getByText(/The worker or agent running it may have stopped/)).toBeInTheDocument();
        expect(dialog().getByText(/retried automatically after 10 minutes/)).toBeInTheDocument();
    });

    it('counts a live heartbeat', async () => {
        fakeHttp(() => ({ body: job({ status: 'running', heartbeat: { ageSeconds: 5, warningSeconds: 120, retryMinutes: null } }) }));
        open();

        expect(await dialog().findByText(/Command running, last heartbeat/)).toBeInTheDocument();
    });

    it('counts a heartbeat from when it was read, so a refresh does not age it', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        fakeHttp(() => ({ body: job({ status: 'running', heartbeat: { ageSeconds: 5, warningSeconds: 120, retryMinutes: null } }) }));
        open();

        await dialog().findByText(/Command running, last heartbeat/);
        for (let refresh = 0; refresh < 30; refresh++) {
            await act(() => vi.advanceTimersByTimeAsync(5000));
        }

        expect(dialog().getByText(/Command running, last heartbeat/)).toBeInTheDocument();
        vi.useRealTimers();
    });

    it('shows the logs again once a failed refresh is followed by one that succeeds', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        let fail = false;
        fakeHttp(() => (fail ? { status: 500, body: {} } : { body: job({ status: 'running' }) }));
        open();

        await dialog().findByText('Production / app');
        fail = true;
        await act(() => vi.advanceTimersByTimeAsync(5000));
        expect(dialog().getByText('Job not found: job-1')).toBeInTheDocument();

        fail = false;
        await act(() => vi.advanceTimersByTimeAsync(5000));
        expect(dialog().getByText('Production / app')).toBeInTheDocument();
        vi.useRealTimers();
    });

    it('reads a job in progress again until it finishes', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const request = fakeHttp(() => ({ body: job({ status: 'running' }) }));
        open();

        await dialog().findByText('Production / app');
        await act(() => vi.advanceTimersByTimeAsync(5000));

        expect(sentRequests(request).length).toBeGreaterThanOrEqual(2);
        vi.useRealTimers();
    });

    it('cancels the job from the modal', async () => {
        fakeHttp(() => ({ body: job({ status: 'running', kind: 'restore', restoreTarget: 'Staging / app', can: { cancel: true } }) }));
        const { user, visit } = open();

        await user.click(await dialog().findByRole('button', { name: 'Cancel job' }));
        expect(innermostDialog().getByText('The target database may be left unusable: Staging / app')).toBeInTheDocument();
        await user.click(innermostDialog().getByRole('button', { name: 'Cancel job' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/backup-jobs/job-1/cancellation', method: 'post' }));
    });

    it('says so when the job cannot be read', async () => {
        fakeHttp(() => ({ status: 403, body: {} }));
        open();

        expect(await dialog().findByText('Job not found: job-1')).toBeInTheDocument();
    });

    it('stays closed without a job, and closes on request', async () => {
        fakeHttp(() => ({ body: job({ logs: [] }) }));
        const { unmount } = open(null);
        expect(screen.getAllByRole('dialog', { hidden: true }).some((element) => element.hasAttribute('open'))).toBe(false);
        unmount();

        const onClose = vi.fn();
        const { user } = open('job-1', onClose);
        expect(await dialog().findByText('No logs available for this job.')).toBeInTheDocument();
        await user.click(dialog().getAllByRole('button', { name: 'Close' }).at(-1)!);
        expect(onClose).toHaveBeenCalled();
    });
});
