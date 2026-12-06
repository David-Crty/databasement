import { router } from '@inertiajs/react';
import { screen, within } from '@testing-library/react';

import { props as viewer, shared } from '@tests/fixtures/scheduled-restore/index/default';
import { props as operator } from '@tests/fixtures/scheduled-restore/index/operator';
import { fakeHttp, firstRequest } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import ScheduledRestoreIndex, { type Props } from '@/pages/scheduled-restore/index';

const render = (props: Props = operator) => renderPage(ScheduledRestoreIndex, { props, shared, url: '/scheduled-restores' });
const table = () => within(screen.getByRole('table'));
const dialog = () => within(screen.getAllByRole('dialog', { hidden: true }).find((element) => element.hasAttribute('open'))!);
const row = operator.scheduledRestores.data[0]!;
const disabledProps = (): Props => ({ ...operator, scheduledRestores: { ...operator.scheduledRestores, data: [{ ...row, enabled: false }] } });

describe('scheduled restores index', () => {
    it('lists the scheduled restores and why a run was skipped, without the actions a viewer may not take', () => {
        render(viewer);

        expect(table().getByText('Nightly staging refresh')).toBeInTheDocument();
        expect(table().getByText('Skipped')).toBeInTheDocument();
        expect(table().getByText('No snapshot is available to restore from yet.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'New Scheduled Restore' })).not.toBeInTheDocument();
        expect(table().queryByRole('button', { name: 'Run now' })).not.toBeInTheDocument();
        expect(table().queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });

    it('filters and sorts through the URL', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = render();

        await user.selectOptions(screen.getAllByRole('combobox', { name: 'Status' })[0]!, '0');
        await vi.waitFor(() =>
            expect(get).toHaveBeenCalledWith('/scheduled-restores', expect.objectContaining({ enabledFilter: '0' }), expect.anything()),
        );

        await user.click(screen.getByRole('button', { name: /^Name/ }));
        expect(get).toHaveBeenLastCalledWith('/scheduled-restores', expect.objectContaining({ sort: 'name', direction: 'desc' }), expect.anything());
    });

    it('links the last run to its restore', () => {
        render();

        expect(table().getByRole('link', { name: 'View restore' })).toHaveAttribute('href', `/restores?search=${row.lastRun!.restoreId}`);
        expect(table().getByText(row.schedule!.translation)).toBeInTheDocument();
    });

    it('explains an empty list, differently when filtering', () => {
        const empty = { ...viewer, scheduledRestores: { ...viewer.scheduledRestores, data: [] } };
        const { unmount } = render(empty);
        expect(screen.getByText('No scheduled restores yet. Create one to refresh a target server on a recurring schedule.')).toBeInTheDocument();
        unmount();

        render({ ...empty, filters: { ...empty.filters, values: { ...empty.filters.values, enabledFilter: '0' } } });
        expect(screen.getByText('No scheduled restores matching your filters.')).toBeInTheDocument();
    });

    it('runs an enabled one at once', async () => {
        const { user, visit } = render();

        await user.click(table().getByRole('button', { name: 'Run now' }));
        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/scheduled-restores/${row.id}/runs`, method: 'post' }));
    });

    it('asks before running a disabled one', async () => {
        const { user, visit } = render(disabledProps());

        await user.click(table().getByRole('button', { name: 'Run now' }));
        expect(dialog().getByText('This scheduled restore is disabled. Do you want to run it anyway?')).toBeInTheDocument();
        expect(visit).not.toHaveBeenCalled();

        await user.click(dialog().getByRole('button', { name: 'Run anyway' }));
        expect(lastVisit(visit).url).toBe(`/scheduled-restores/${row.id}/runs`);
    });

    it('reports a run the target rejects', async () => {
        const { user, visit } = render();
        visit.mockImplementationOnce((_, options) => options?.onError?.({ schema_name: 'Cannot restore over the application database.' }));

        await user.click(table().getByRole('button', { name: 'Run now' }));

        expect(await screen.findByText('Cannot restore over the application database.')).toBeInTheDocument();
    });

    it('confirms deleting one', async () => {
        const { user, visit } = render();

        await user.click(table().getByRole('button', { name: 'Delete' }));
        await user.click(dialog().getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/scheduled-restores/${row.id}`, method: 'delete' }));
    });

    it('creates one in three steps', async () => {
        const [source] = operator.form.sources;
        const [target] = operator.form.targets;
        const request = fakeHttp(() => ({
            body: {
                target: { id: target!.value, name: 'Staging', type: 'mysql', typeLabel: 'MySQL' },
                databases: ['staging_db'],
                schemaName: null,
                files: [],
            },
        }));
        const { user, visit } = render();

        await user.click(screen.getByRole('button', { name: 'New Scheduled Restore' }));
        await user.type(dialog().getByRole('textbox', { name: 'Name' }), 'Nightly refresh');
        await user.selectOptions(dialog().getByRole('combobox', { name: 'Schedule' }), String(operator.form.schedules[0]!.value));
        await user.click(dialog().getByRole('button', { name: 'Next' }));

        expect(dialog().getByRole('combobox', { name: 'Source database' })).toBeDisabled();
        await user.selectOptions(dialog().getByRole('combobox', { name: 'Source Server' }), String(source!.value));
        await user.selectOptions(dialog().getByRole('combobox', { name: 'Source database' }), 'app');
        await user.click(dialog().getByRole('button', { name: 'Next' }));

        await user.selectOptions(dialog().getByRole('combobox', { name: 'Target Server' }), String(target!.value));
        const name = await dialog().findByRole('textbox', { name: 'Destination database name' });
        expect(firstRequest(request).url).toBe(`/restore-targets/${target!.value}`);

        await user.click(name);
        await user.click(dialog().getByRole('option', { name: 'staging_db' }));
        expect(dialog().getByText('Latest completed at run time')).toBeInTheDocument();
        await user.click(dialog().getByRole('button', { name: 'Create scheduled restore' }));

        expect(lastVisit(visit)).toEqual({
            url: '/scheduled-restores',
            method: 'post',
            data: {
                name: 'Nightly refresh',
                source_server_id: source!.value,
                source_database_name: 'app',
                target_server_id: target!.value,
                schema_name: 'staging_db',
                backup_schedule_id: operator.form.schedules[0]!.value,
                enabled: true,
                options: { force_database: false, owner_user: '', parallel_restore: false },
            },
        });
    });

    it('edits one, going back to the step the server rejects', async () => {
        fakeHttp(() => ({
            body: {
                target: { id: row.form.target_server_id, name: 'Staging', type: 'mysql', typeLabel: 'MySQL' },
                databases: [],
                schemaName: null,
                files: [],
            },
        }));
        const { user, visit } = render();

        await user.click(table().getByRole('button', { name: 'Edit' }));
        expect(dialog().getByRole('textbox', { name: 'Name' })).toHaveValue('Nightly');

        await user.click(dialog().getByRole('button', { name: 'Next' }));
        await user.click(dialog().getByRole('button', { name: 'Next' }));
        expect(await dialog().findByRole('textbox', { name: 'Destination database name' })).toHaveValue('restored_db');

        visit.mockImplementationOnce((_, options) => options?.onError?.({ name: 'The name field is required.' }));
        await user.click(dialog().getByRole('button', { name: 'Save Changes' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/scheduled-restores/${row.id}`, method: 'put' }));
        expect(dialog().getByText('The name field is required.')).toBeInTheDocument();
        expect(dialog().getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
    });
});
