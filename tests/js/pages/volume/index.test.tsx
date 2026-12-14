import { router } from '@inertiajs/react';
import { screen, within } from '@testing-library/react';

import { props as manager, shared } from '@tests/fixtures/volume/index/manager';
import { props as viewer } from '@tests/fixtures/volume/index/default';
import { renderPage } from '@tests/render-page';
import VolumeIndex from '@/pages/volume/index';

const table = () => within(screen.getByRole('table'));

describe('volumes index', () => {
    it('lists the volumes with their configuration and usage', () => {
        renderPage(VolumeIndex, { props: viewer, shared, url: '/volumes' });

        expect(table().getByText('Capped')).toBeInTheDocument();
        expect(table().getByText('3 GB')).toBeInTheDocument();
        expect(table().getByText('Limit: 10 GB', { normalizer: (text) => text.replace(/\s+/g, ' ').trim() })).toBeInTheDocument();
        expect(table().getByText('/var/backups')).toBeInTheDocument();
    });

    it('offers add, edit and delete only to who may', () => {
        const { unmount } = renderPage(VolumeIndex, { props: viewer, shared, url: '/volumes' });
        expect(screen.queryByRole('link', { name: 'Add Volume' })).not.toBeInTheDocument();
        expect(table().queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        unmount();

        renderPage(VolumeIndex, { props: manager, shared, url: '/volumes' });
        expect(screen.getByRole('link', { name: 'Add Volume' })).toHaveAttribute('href', '/volumes/create');
        expect(table().getByRole('link', { name: 'Edit' })).toBeInTheDocument();
    });

    it('explains an empty list, differently when searching', () => {
        const empty = { ...viewer, volumes: { ...viewer.volumes, data: [] } };

        const { unmount } = renderPage(VolumeIndex, { props: empty, shared, url: '/volumes' });
        expect(screen.getByText('No volumes yet.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Create your first one.' })).not.toBeInTheDocument();
        unmount();

        const { unmount: unmountManager } = renderPage(VolumeIndex, {
            props: { ...manager, volumes: { ...manager.volumes, data: [] } },
            shared,
            url: '/volumes',
        });
        expect(screen.getByRole('link', { name: 'Create your first one.' })).toBeInTheDocument();
        unmountManager();

        renderPage(VolumeIndex, { props: { ...empty, filters: { ...empty.filters, values: { search: 'zzz' } } }, shared, url: '/volumes' });
        expect(screen.getByText('No volumes found matching your search.')).toBeInTheDocument();
    });

    it('sorts through the URL', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = renderPage(VolumeIndex, { props: viewer, shared, url: '/volumes?sort=name&direction=asc' });

        await user.click(screen.getByRole('button', { name: /^Name/ }));

        expect(get).toHaveBeenCalledWith('/volumes', { sort: 'name', direction: 'desc' }, expect.objectContaining({ only: ['volumes', 'filters'] }));

        await user.click(screen.getByRole('button', { name: /^Name/ }));

        expect(get.mock.lastCall![1]).toEqual({ sort: 'name', direction: 'asc' });
    });

    it('searches after typing stops', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = renderPage(VolumeIndex, { props: viewer, shared, url: '/volumes' });

        await user.type(screen.getAllByRole('textbox', { name: 'Search...' })[0]!, 'prod');

        await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/volumes', expect.objectContaining({ search: 'prod' }), expect.anything()));
        expect(get).toHaveBeenCalledExactlyOnceWith('/volumes', expect.not.objectContaining({ page: expect.anything() }), expect.anything());
    });

    it('keeps a sort chosen while a search is still pending', async () => {
        const get = vi.spyOn(router, 'get').mockImplementation(() => undefined);
        const { user } = renderPage(VolumeIndex, { props: viewer, shared, url: '/volumes' });

        await user.type(screen.getAllByRole('textbox', { name: 'Search...' })[0]!, 'prod');
        await user.click(screen.getByRole('button', { name: /^Name/ }));

        await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(2));
        expect(get.mock.lastCall![1]).toEqual({ search: 'prod', sort: 'name', direction: 'desc' });
    });

    it('confirms a deletion, warning about the snapshots that go with it', async () => {
        const volume = manager.volumes.data[0]!;
        const withSnapshots = {
            ...manager,
            volumes: { ...manager.volumes, data: [{ ...volume, exclusiveSnapshotsCount: 2, hasSnapshotFiles: true }] },
        };
        const { user, visit } = renderPage(VolumeIndex, { props: withSnapshots, shared, url: '/volumes' });

        await user.click(table().getByRole('button', { name: 'Delete' }));
        expect(router.reload).toHaveBeenCalledWith({ only: ['volumes'] });
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByText('2 snapshots will also be deleted.')).toBeInTheDocument();

        await user.click(dialog.getByRole('checkbox'));
        await user.click(dialog.getByRole('button', { name: 'Delete' }));

        expect(visit).toHaveBeenCalledWith(
            { url: `/volumes/${volume.id}`, method: 'delete' },
            expect.objectContaining({ data: { keep_files: true } }),
        );
    });
});
