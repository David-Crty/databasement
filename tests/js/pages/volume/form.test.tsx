import { screen, waitFor, within } from '@testing-library/react';

import { props as createProps, shared } from '@tests/fixtures/volume/create/default';
import { props as editProps } from '@tests/fixtures/volume/edit/default';
import { fakeHttp, firstRequest } from '@tests/fake-http';
import { lastVisit, renderPage } from '@tests/render-page';
import VolumeCreate from '@/pages/volume/create';
import VolumeEdit from '@/pages/volume/edit';

describe('volume form', () => {
    it('shows the fields of the chosen storage type and sends only its config', async () => {
        const { user, visit } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });

        expect(screen.getByRole('textbox', { name: 'Path' })).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Volume Name' }), 'Backups');
        await user.click(screen.getByRole('radio', { name: /Amazon S3/ }));
        expect(screen.queryByRole('textbox', { name: 'Path' })).not.toBeInTheDocument();
        await user.type(screen.getByRole('textbox', { name: 'S3 Bucket Name' }), 'my-bucket');

        await user.click(screen.getByRole('button', { name: 'Create Volume' }));

        const { url, method, data } = lastVisit(visit);
        expect(url).toBe('/volumes');
        expect(method).toBe('post');
        expect(data).toEqual(
            expect.objectContaining({ name: 'Backups', type: 's3', config: expect.objectContaining({ bucket: 'my-bucket', region: 'us-east-1' }) }),
        );
        expect(data.config).not.toHaveProperty('path');
    });

    it('asks for the notify-only choice once a storage limit is set', async () => {
        const { user } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });

        expect(screen.queryByRole('checkbox', { name: /only notify/ })).not.toBeInTheDocument();
        await user.type(screen.getByRole('spinbutton', { name: 'Maximum storage (GB)' }), '10');
        expect(screen.getByRole('checkbox', { name: /only notify/ })).toBeInTheDocument();
    });

    it('tests the connection with the unsaved config', async () => {
        const request = fakeHttp(() => ({ body: { success: true, message: 'Connection successful!' } }));
        const { user } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });

        await user.type(screen.getByRole('textbox', { name: 'Path' }), '/data');
        await user.click(screen.getByRole('button', { name: 'Test Connection' }));

        expect(await screen.findByText('Connection successful!')).toBeInTheDocument();
        expect(firstRequest(request).json).toEqual({ type: 'local', config: { path: '/data' }, volume_id: '' });
    });

    it('reports a connection test missing required fields', async () => {
        fakeHttp(() => ({ status: 422, body: { message: 'Invalid', errors: { 'config.path': ['Required'] } } }));
        const { user } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });

        await user.click(screen.getByRole('button', { name: 'Test Connection' }));

        expect(await screen.findByText('Please fill in all required configuration fields.')).toBeInTheDocument();
    });

    it('edits a volume without changing its type, keeping blank secrets', async () => {
        const { user, visit } = renderPage(VolumeEdit, { props: editProps, shared, url: `/volumes/${editProps.volume.id}/edit` });

        expect(screen.getByRole('radio', { name: /SFTP/ })).toBeChecked();
        expect(screen.getByRole('radio', { name: /Amazon S3/ })).toBeDisabled();
        expect(screen.getByLabelText('Password')).toHaveAttribute('placeholder', 'Leave blank to keep current');

        await user.click(screen.getByRole('button', { name: 'Update Volume' }));

        const { url, method, data } = lastVisit(visit);
        expect(url).toBe(`/volumes/${editProps.volume.id}`);
        expect(method).toBe('put');
        expect(data.config).toEqual(expect.objectContaining({ host: 'h', password: '' }));
    });

    it('reads a flag stored as "0" as off, as the server does', () => {
        const volume = { ...editProps.volume, type: 'ftp' as const, config: { host: 'h', ssl: '0', passive: '1' } };
        renderPage(VolumeEdit, { props: { ...editProps, volume }, shared, url: '/volumes/x/edit' });

        expect(screen.getByRole('checkbox', { name: 'Use SSL/TLS (FTPS)' })).not.toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'Passive Mode' })).toBeChecked();
    });

    it('locks the location of a volume holding snapshots but not its credentials', () => {
        renderPage(VolumeEdit, { props: { ...editProps, volume: { ...editProps.volume, locked: true } }, shared, url: '/volumes/x/edit' });

        expect(screen.getByText(/storage location is locked/)).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Host' })).toBeDisabled();
        expect(screen.getByLabelText('Password')).toBeEnabled();
    });

    it('shows validation errors next to their field', async () => {
        const { user, visit } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });
        visit.mockImplementation((_url, options) => options?.onError?.({ name: 'The name field is required.' }));

        await user.click(screen.getByRole('button', { name: 'Create Volume' }));

        const name = screen.getByRole('textbox', { name: 'Volume Name' });
        expect(name).toHaveAttribute('aria-invalid', 'true');
        expect(within(name.closest('fieldset')!).getByText('The name field is required.')).toBeInTheDocument();
        expect(screen.getByText('1 field needs your attention')).toBeInTheDocument();
    });

    it('focuses the first field this response flagged, not one flagged before', async () => {
        const { user, visit } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });
        visit.mockImplementationOnce((_url, options) => options?.onError?.({ name: 'The name field is required.' }));
        await user.click(screen.getByRole('button', { name: 'Create Volume' }));

        visit.mockImplementationOnce((_url, options) => options?.onError?.({ 'config.path': 'The config.path field is required.' }));
        await user.click(screen.getByRole('button', { name: 'Create Volume' }));

        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Path' })).toHaveFocus());
    });

    it('clears an error once its field is edited, keeping the others', async () => {
        const { user, visit } = renderPage(VolumeCreate, { props: createProps, shared, url: '/volumes/create' });
        visit.mockImplementation((_url, options) =>
            options?.onError?.({ name: 'The name field is required.', 'config.path': 'The config.path field is required.' }),
        );
        await user.click(screen.getByRole('button', { name: 'Create Volume' }));
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Volume Name' })).toHaveFocus());

        await user.type(screen.getByRole('textbox', { name: 'Path' }), '/data');

        const path = screen.getByRole('textbox', { name: 'Path' });
        expect(path).not.toHaveAttribute('aria-invalid');
        expect(within(path.closest('fieldset')!).queryByText('The config.path field is required.')).not.toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Volume Name' })).toHaveAttribute('aria-invalid', 'true');
    });
});
