import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { VersionStatus } from '@/components/version-status';
import type { VersionStatus as Status } from '@/types';

const status = (overrides: Partial<Status>): Status => ({
    current: 'v1.0.0',
    commitHash: null,
    latest: 'v1.0.0',
    releaseUrl: 'https://github.com/x/y/releases/tag/v1.0.0',
    upToDate: true,
    ...overrides,
});

const open = async (value: Status) => {
    render(<VersionStatus status={value} repositoryUrl="https://github.com/x/y" />);
    await userEvent.click(screen.getByRole('button'));
};

describe('version status', () => {
    it('confirms the latest version is running', async () => {
        await open(status({}));

        expect(screen.getByText('You are running the latest version')).toBeInTheDocument();
        expect(
            screen.getByText('docker compose pull docker compose up -d', { normalizer: (t) => t.replace(/\s+/g, ' ').trim() }),
        ).toBeInTheDocument();
    });

    it('advertises an available update', async () => {
        render(<VersionStatus status={status({ latest: 'v1.2.0', upToDate: false })} repositoryUrl="https://github.com/x/y" />);

        expect(screen.getByRole('button', { name: /v1.2.0 available/ })).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: /v1.2.0 available/ }));
        expect(screen.getByText('Update available:')).toBeInTheDocument();
    });

    it('falls back to the commit hash, then to a plain link', async () => {
        const { unmount } = render(
            <VersionStatus status={status({ current: null, commitHash: 'abc1234', latest: null, upToDate: false })} repositoryUrl="" />,
        );
        expect(screen.getByRole('button', { name: 'abc1234' })).toBeInTheDocument();
        unmount();

        await open(status({ current: null, latest: null, upToDate: false }));
        expect(screen.getByText('Could not determine version information.')).toBeInTheDocument();
    });
});
