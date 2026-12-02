import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/configuration/notification/default';
import { props as readOnlyProps } from '@tests/fixtures/configuration/notification/read-only';
import { lastVisit, renderPage } from '@tests/render-page';
import NotificationConfiguration from '@/pages/configuration/notification';

const [email, slack] = props.channels as [(typeof props.channels)[number], (typeof props.channels)[number]];
const render = () => renderPage(NotificationConfiguration, { props, shared, url: '/configuration/notification' });
const row = (name: string) => within(within(screen.getByRole('table')).getByText(name).closest('tr')!);

describe('notification configuration', () => {
    it('lists the channels with their type and summary', () => {
        render();

        expect(row(email.name).getByText(email.name)).toBeInTheDocument();
        expect(row(email.name).getByText('Email')).toBeInTheDocument();
        expect(row(email.name).getByText(email.summary)).toBeInTheDocument();
        expect(row(slack.name).getByText('Slack')).toBeInTheDocument();
    });

    it('adds a channel with the fields of the chosen type', async () => {
        const { user, visit } = render();

        await user.click(screen.getByRole('button', { name: 'Add Channel' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('textbox', { name: 'Recipient Emails' })).toBeInTheDocument();

        await user.type(dialog.getByRole('textbox', { name: 'Name' }), 'Bot');
        await user.selectOptions(dialog.getByRole('combobox', { name: 'Type' }), 'telegram');
        expect(dialog.queryByRole('textbox', { name: 'Recipient Emails' })).not.toBeInTheDocument();
        await user.type(dialog.getByLabelText('Bot Token'), 'secret-token');
        await user.type(dialog.getByRole('textbox', { name: 'Chat ID' }), '-42');
        await user.click(dialog.getByRole('button', { name: 'Save' }));

        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({
                url: '/configuration/notification/channels',
                method: 'post',
                data: { name: 'Bot', type: 'telegram', config: { bot_token: 'secret-token', chat_id: '-42' } },
            }),
        );
    });

    it.each([
        ['slack', 'Webhook URL'],
        ['discord', 'Channel ID'],
        ['discord_webhook', 'Webhook URL'],
        ['pushover', 'User Key'],
        ['gotify', 'Server URL'],
        ['pushplus', 'Topic (optional)'],
        ['webhook', 'Secret (optional)'],
    ])('asks a new %s channel for its fields', async (type, label) => {
        const { user } = render();

        await user.click(screen.getByRole('button', { name: 'Add Channel' }));
        const dialog = within(screen.getByRole('dialog'));
        await user.selectOptions(dialog.getByRole('combobox', { name: 'Type' }), type);

        expect(dialog.getByLabelText(label)).toBeInTheDocument();
    });

    it('edits a channel, keeping a stored secret left blank', async () => {
        const { user, visit } = render();

        await user.click(row(slack.name).getByRole('button', { name: 'Edit' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('textbox', { name: 'Type' })).toHaveValue('Slack');
        expect(dialog.getByLabelText('Webhook URL')).toHaveAttribute('placeholder', '********');
        expect(dialog.getByText('Leave password fields blank to keep existing values.')).toBeInTheDocument();

        await user.click(dialog.getByRole('button', { name: 'Save' }));
        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({
                url: `/configuration/notification/channels/${slack.id}`,
                method: 'put',
                data: expect.objectContaining({ config: { webhook_url: '' } }),
            }),
        );
    });

    it('sends a test notification', async () => {
        const { user, visit } = render();

        await user.click(row(email.name).getByRole('button', { name: 'Test' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/configuration/notification/channels/${email.id}/test`, method: 'post' }));
    });

    it('deletes a channel after confirming', async () => {
        const { user, visit } = render();

        await user.click(row(email.name).getByRole('button', { name: 'Delete' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/configuration/notification/channels/${email.id}`, method: 'delete' }));
    });

    it('is read-only without the ability, and says when there is no channel', () => {
        renderPage(NotificationConfiguration, { props: readOnlyProps, shared, url: '/configuration/notification' });

        expect(screen.getByText('No notification channels configured.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Add Channel' })).not.toBeInTheDocument();
    });

    it('offers no action on a channel without the ability', () => {
        renderPage(NotificationConfiguration, { props: { ...props, can: { manage: false } }, shared, url: '/configuration/notification' });

        expect(row(email.name).queryByRole('button')).not.toBeInTheDocument();
    });
});
