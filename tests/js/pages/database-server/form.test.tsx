import { screen, waitFor, within } from '@testing-library/react';

import { firstRequest } from '@tests/fake-http';
import { lastVisit } from '@tests/render-page';

import { answerJson, createProps, editProps, renderCreate, renderEdit } from '../../components/database-server/render-server-form';

describe('database server form pages', () => {
    it('creates a server with the fields of its type', async () => {
        const { user, visit } = renderCreate();

        await user.type(screen.getByRole('textbox', { name: 'Server Name' }), 'Prod');
        await user.click(screen.getByRole('radio', { name: /PostgreSQL/ }));
        await user.type(screen.getByRole('textbox', { name: 'Host' }), 'pg.local');
        await user.click(screen.getByRole('button', { name: 'Create Database Server' }));

        const { url, method, data } = lastVisit(visit);
        expect(url).toBe('/database-servers');
        expect(method).toBe('post');
        expect(data).toEqual(
            expect.objectContaining({ name: 'Prod', database_type: 'postgres', host: 'pg.local', port: '5432', backups: [createProps.newBackup] }),
        );
        expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/database-servers');
    });

    it('edits a server, keeping blank secrets and the page to return to', async () => {
        const request = answerJson({ 'database-discoveries': { body: { databases: ['app_db'] } } });
        const { user, visit } = renderEdit();

        expect(screen.getByRole('radio', { name: /PostgreSQL/ })).toBeChecked();
        expect(screen.getByLabelText('Password')).toHaveAttribute('placeholder', 'Leave blank to keep current');
        await waitFor(() => expect(request).toHaveBeenCalled());
        expect(firstRequest(request).json).toEqual(expect.objectContaining({ server_id: editProps.server.id, password: '' }));

        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        const { url, method, data } = lastVisit(visit);
        expect(url).toBe(`/database-servers/${editProps.server.id}`);
        expect(method).toBe('put');
        expect(data).toEqual(expect.objectContaining({ password: '', ssh_password: '', return_url: editProps.returnUrl }));
    });

    it('points at the first invalid field when saving fails', async () => {
        answerJson({});
        const { user, visit } = renderEdit();
        visit.mockImplementation((_url, options) => options?.onError?.({ dump_flags: 'The dump flags field is invalid.' }));

        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        expect(screen.getByText('1 field needs your attention')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Extra Dump Flags' })).toHaveAttribute('aria-invalid', 'true');

        await user.type(screen.getByRole('textbox', { name: 'Extra Dump Flags' }), ' --quick');

        const flags = screen.getByRole('textbox', { name: 'Extra Dump Flags' });
        expect(flags).not.toHaveAttribute('aria-invalid');
        expect(within(flags.closest('fieldset')!).queryByText('The dump flags field is invalid.')).not.toBeInTheDocument();
    });

    it('shows and focuses an invalid GFS tier other than daily', async () => {
        answerJson({});
        const { user, visit } = renderEdit();
        visit.mockImplementation((_url, options) =>
            options?.onError?.({ 'backups.0.gfs_keep_weekly': 'The weekly tier may not be greater than 52.' }),
        );

        await user.click(screen.getByRole('radio', { name: /GFS/ }));
        await user.click(screen.getByRole('button', { name: 'Update Database Server' }));

        expect(screen.getByText('The weekly tier may not be greater than 52.', { selector: 'p' })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole('spinbutton', { name: /Weekly/ })).toHaveFocus());
    });
});
