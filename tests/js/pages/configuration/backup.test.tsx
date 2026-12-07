import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/configuration/backup/default';
import { props as readOnlyProps } from '@tests/fixtures/configuration/backup/read-only';
import { props as superAdminProps } from '@tests/fixtures/configuration/backup/super-admin';
import { fakeHttp, lastRequest, settleHttp } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import BackupConfiguration from '@/pages/configuration/backup';

const [inUse, , unused] = props.schedules as [(typeof props.schedules)[number], unknown, (typeof props.schedules)[number]];
const render = (overrides: Partial<typeof props> = {}) =>
    renderPage(BackupConfiguration, { props: { ...props, ...overrides }, shared, url: '/configuration/backup' });
const schedulesTable = () => within(screen.getAllByRole('table')[0]!);
const row = (name: string) => within(schedulesTable().getByText(name).closest('tr')!);

describe('backup configuration', () => {
    it('lists the schedules with what uses them', async () => {
        const { user } = render();

        expect(row(inUse.name).getByText(inUse.expression)).toBeInTheDocument();
        expect(row(inUse.name).getByText(inUse.description)).toBeInTheDocument();
        expect(row(unused.name).queryByText(/server/)).not.toBeInTheDocument();

        await user.hover(row(inUse.name).getByText('1 server'));
        expect(await screen.findByRole('tooltip')).toHaveTextContent(inUse.servers.names);
        expect(row(inUse.name).getByText('1 scheduled restore')).toBeInTheDocument();
    });

    it('adds a schedule, describing the cron expression as it is typed', async () => {
        const request = fakeHttp(() => ({ body: { description: 'Once every 3 hours' } }));
        const { user, visit } = render();

        await user.click(screen.getByRole('button', { name: 'Add Schedule' }));
        const dialog = within(screen.getByRole('dialog'));
        await user.type(dialog.getByRole('textbox', { name: 'Name' }), 'Every 3 Hours');
        await user.type(dialog.getByRole('textbox', { name: 'Cron Expression' }), '0 */3 * * *');

        expect(await dialog.findByText('Once every 3 hours')).toBeInTheDocument();
        expect(lastRequest(request).url).toContain('/cron-description?expression=0');

        await user.click(dialog.getByRole('button', { name: 'Save' }));
        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({
                url: '/configuration/backup/schedules',
                method: 'post',
                data: { name: 'Every 3 Hours', expression: '0 */3 * * *' },
            }),
        );
    });

    it('flags an invalid cron expression', async () => {
        fakeHttp(() => ({ body: { description: null } }));
        const { user } = render();

        await user.click(row(unused.name).getByRole('button', { name: 'Edit' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText(unused.description)).toBeInTheDocument();

        await user.clear(dialog.getByRole('textbox', { name: 'Cron Expression' }));
        await user.type(dialog.getByRole('textbox', { name: 'Cron Expression' }), 'nope');

        expect(await dialog.findByText('Invalid cron expression.')).toBeInTheDocument();
    });

    it('drops the description of the previous expression, even when the new one cannot be described', async () => {
        const request = fakeHttp(() => ({ status: 500, body: {} }));
        const { user } = render();

        await user.click(row(unused.name).getByRole('button', { name: 'Edit' }));
        const dialog = within(screen.getByRole('dialog'));
        await user.type(dialog.getByRole('textbox', { name: 'Cron Expression' }), '1');
        expect(dialog.queryByText(unused.description)).not.toBeInTheDocument();

        await vi.waitFor(() => expect(request).toHaveBeenCalled());
        await settleHttp();
        expect(dialog.queryByText(unused.description)).not.toBeInTheDocument();
        expect(dialog.queryByText('Invalid cron expression.')).not.toBeInTheDocument();
    });

    it('deletes an unused schedule, and explains why one in use cannot be', async () => {
        const { user, visit } = render();

        await user.click(row(inUse.name).getByRole('button', { name: 'Delete' }));
        let dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText(inUse.deleteBlockedReason!)).toBeInTheDocument();
        expect(dialog.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        await user.click(dialog.getByRole('button', { name: 'Cancel' }));

        await user.click(row(unused.name).getByRole('button', { name: 'Delete' }));
        dialog = within(screen.getByRole('dialog'));
        await user.click(dialog.getByRole('button', { name: 'Delete' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/configuration/backup/schedules/${unused.id}`, method: 'delete' }));
    });

    it('saves the settings, keeping the level within the chosen algorithm', async () => {
        const { user, visit } = render();

        expect(screen.queryByRole('switch', { name: 'Multithreaded Compression' })).not.toBeInTheDocument();
        await user.selectOptions(screen.getByRole('combobox', { name: 'Compression' }), 'zstd');
        expect(screen.getByText('6 / 19')).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Multithreaded Compression' })).toBeInTheDocument();

        await user.selectOptions(screen.getByRole('combobox', { name: 'Compression' }), 'encrypted');
        expect(screen.getByRole('link', { name: 'To customise the encryption key, check the documentation.' })).toBeInTheDocument();

        await user.clear(screen.getByRole('spinbutton', { name: 'Job Tries' }));
        await user.type(screen.getByRole('spinbutton', { name: 'Job Tries' }), '5');
        await user.click(screen.getByRole('switch', { name: 'Verify Snapshot Files' }));
        expect(screen.queryByRole('textbox', { name: 'Verify Files Cron' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Save Backup Settings' }));
        expect(lastVisit(visit)).toEqual({
            url: '/configuration/backup',
            method: 'put',
            data: { ...props.settings, compression: 'encrypted', job_tries: 5, verify_files: false },
        });
    });

    it('clamps the level when moving to an algorithm with a lower ceiling', async () => {
        const { user } = render({ settings: { ...props.settings, compression: 'zstd', compression_level: 19 } });

        await user.selectOptions(screen.getByRole('combobox', { name: 'Compression' }), 'gzip');

        expect(screen.getByText('9 / 9')).toBeInTheDocument();
    });

    it('runs the cleanup and the file verification now', async () => {
        const { user, visit } = render();

        const [cleanup, verification] = screen.getAllByRole('button', { name: 'Run now' });
        await user.click(cleanup!);
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/configuration/backup/snapshot-cleanups', method: 'post' }));
        await user.click(verification!);
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: '/configuration/backup/snapshot-file-verifications', method: 'post' }));
        expect(screen.getByText(props.cronDescriptions.cleanup_cron)).toBeInTheDocument();
    });

    it('is read-only without the ability', () => {
        renderPage(BackupConfiguration, { props: readOnlyProps, shared, url: '/configuration/backup' });

        expect(screen.queryByRole('button', { name: 'Add Schedule' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Run now' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Save Backup Settings' })).not.toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Working Directory' })).toBeDisabled();
        expect(screen.queryByText('Hook Scripts')).not.toBeInTheDocument();
    });

    it('lets a super admin write the hook scripts, with their variables', async () => {
        const { user, visit } = renderPage(BackupConfiguration, { props: superAdminProps, shared, url: '/configuration/backup' });

        const script = screen.getByRole('textbox', { name: 'Post-restore Script' });
        expect(screen.getByRole('textbox', { name: 'Post-backup Script' })).toHaveValue(superAdminProps.settings.post_backup_script);

        await user.click(screen.getAllByRole('button', { name: 'Available variables' })[1]!);
        expect(screen.getByText('$RESTORE_DATABASE_NAME')).toHaveAttribute('title', 'Target database name');

        await user.type(script, 'echo done');
        await user.click(screen.getByRole('button', { name: 'Save Backup Settings' }));
        expect(lastVisit(visit).data).toEqual(expect.objectContaining({ post_restore_script: 'echo done' }));
    });
});
