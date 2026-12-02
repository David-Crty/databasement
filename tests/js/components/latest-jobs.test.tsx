import { screen } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/dashboard/index/default';
import { renderPage } from '@tests/render-page';
import { LatestJobs } from '@/components/latest-jobs';

describe('LatestJobs', () => {
    it('on a server page, names the servers without linking and filters the full lists on it', () => {
        renderPage(
            () => (
                <LatestJobs
                    jobs={props.latestJobs!}
                    status="all"
                    statusOptions={props.statusOptions}
                    onStatusChange={() => undefined}
                    onViewLogs={() => undefined}
                    serverId="server-1"
                />
            ),
            { props: {}, shared },
        );

        expect(screen.queryByRole('link', { name: 'Production' })).not.toBeInTheDocument();
        expect(screen.getAllByText('Production')).not.toHaveLength(0);
        expect(screen.getByRole('link', { name: 'View all snapshots' })).toHaveAttribute('href', '/snapshots?serverFilter=server-1');
        expect(screen.getByRole('link', { name: 'View all restores' })).toHaveAttribute('href', '/restores?targetServerFilter=server-1');
    });
});
