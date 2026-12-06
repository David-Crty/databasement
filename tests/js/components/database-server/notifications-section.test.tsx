import { screen, within } from '@testing-library/react';

import { settleHttp } from '@tests/fake-http';
import { lastVisit } from '@tests/render-page';

import { answerJson, editProps, renderEdit } from './render-server-form';

function section() {
    return screen.getByRole('region', { name: 'Notifications' });
}

describe('server form: notifications', () => {
    it('lists the channels the server notifies and sends the picked ones', async () => {
        answerJson({});
        const { user, visit } = renderEdit();
        const channel = editProps.notificationChannels[0];

        const card = within(section()).getByRole('checkbox', { name: new RegExp(channel?.label ?? '') });
        expect(card).toHaveAttribute('aria-checked', 'true');
        expect(within(section()).getByText('1 of 1 selected')).toBeInTheDocument();
        expect(within(section()).getByText('1 channel')).toBeInTheDocument();

        await user.click(card);
        expect(within(section()).getByText('No channels selected.')).toBeInTheDocument();
        await user.click(card);

        await user.click(within(section()).getByRole('button', { name: 'Clear all' }));
        await user.click(within(section()).getByRole('radio', { name: /All channels/ }));
        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        expect(lastVisit(visit).data).toEqual(expect.objectContaining({ notification_channel_selection: 'all', notification_channel_ids: [] }));
    });

    it('says when notifications are off', async () => {
        answerJson({});
        const { user } = renderEdit();

        await user.click(within(section()).getByRole('radio', { name: /Disabled/ }));

        expect(within(section()).getByText('Notifications are disabled for this server. No alerts will be sent.')).toBeInTheDocument();
        expect(within(section()).queryByRole('radio', { name: /All channels/ })).not.toBeInTheDocument();
    });

    it('points to the channel settings when there is none, and lets a server notifying specific channels switch to all', async () => {
        answerJson({});
        const { user, visit } = renderEdit({ notificationChannels: [] });
        visit.mockImplementation((_url, options) => options?.onError?.({ 'notification_channel_ids.0': 'The selected channel is invalid.' }));
        await settleHttp();

        expect(within(section()).getByRole('link', { name: 'Create your first channel' })).toHaveAttribute('target', '_blank');

        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));
        expect(within(section()).getByText('Select at least one channel, or switch to “All channels”.')).toBeInTheDocument();

        await user.click(within(section()).getByRole('radio', { name: /All channels/ }));
        expect(within(section()).queryByText('Select at least one channel, or switch to “All channels”.')).not.toBeInTheDocument();
    });

    it('shows a missing channel next to the picker', async () => {
        answerJson({});
        const { user, visit } = renderEdit();
        visit.mockImplementation((_url, options) =>
            options?.onError?.({ notification_channel_ids: 'The notification channel ids field is required.' }),
        );

        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        expect(within(section()).getByText('Select at least one channel, or switch to “All channels”.')).toBeInTheDocument();
    });
});
