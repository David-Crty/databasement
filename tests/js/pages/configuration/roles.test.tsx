import { screen, within } from '@testing-library/react';

import { props, shared } from '@tests/fixtures/configuration/roles/default';
import { props as readOnlyProps } from '@tests/fixtures/configuration/roles/read-only';
import { lastVisit, renderPage } from '@tests/render-page';
import RolesConfiguration from '@/pages/configuration/roles';

const custom = props.roles.find((role) => !role.builtIn)!;
const render = () => renderPage(RolesConfiguration, { props, shared, url: '/configuration/roles' });
const row = (name: string) => within(screen.getByText(name, { selector: 'code' }).closest('tr')!);

describe('roles configuration', () => {
    it('lists the roles with their abilities and members', () => {
        render();

        expect(row('admin').getByText('Built-in')).toBeInTheDocument();
        expect(row('admin').queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
        expect(row(custom.name).getByText(custom.title)).toBeInTheDocument();
        expect(row(custom.name).getByText(custom.abilities[0]!.label)).toBeInTheDocument();
        expect(row(custom.name).getByText(String(custom.members))).toBeInTheDocument();
    });

    it('creates a role with the chosen abilities', async () => {
        const { user, visit } = render();

        await user.click(screen.getByRole('button', { name: 'New role' }));
        const dialog = within(screen.getByRole('dialog'));
        await user.type(dialog.getByRole('textbox', { name: 'Name' }), 'Backup Operator');
        await user.click(dialog.getByRole('checkbox', { name: /Run backups/ }));
        await user.click(dialog.getByRole('button', { name: 'Save' }));

        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({ url: '/configuration/roles', method: 'post', data: { title: 'Backup Operator', abilities: ['run-backups'] } }),
        );
    });

    it('edits a role from its abilities', async () => {
        const { user, visit } = render();

        await user.click(row(custom.name).getByRole('button', { name: 'Edit' }));
        const dialog = within(screen.getByRole('dialog'));
        expect(dialog.getByRole('heading', { name: 'Edit role' })).toBeInTheDocument();
        expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue(custom.title);
        await user.click(dialog.getByRole('checkbox', { name: /Run backups/ }));
        await user.click(dialog.getByRole('button', { name: 'Save' }));

        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({ url: `/configuration/roles/${custom.id}`, method: 'put', data: { title: custom.title, abilities: [] } }),
        );
    });

    it('deletes an unassigned custom role after confirming', async () => {
        const { user, visit } = renderPage(RolesConfiguration, {
            props: { ...props, roles: props.roles.map((role) => (role.id === custom.id ? { ...role, members: 0 } : role)) },
            shared,
            url: '/configuration/roles',
        });

        await user.click(row(custom.name).getByRole('button', { name: 'Delete' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

        expect(lastVisit(visit)).toEqual(expect.objectContaining({ url: `/configuration/roles/${custom.id}`, method: 'delete' }));
    });

    it('explains why an assigned role cannot be deleted', async () => {
        const { user } = render();

        await user.click(row(custom.name).getByRole('button', { name: 'Delete' }));
        const dialog = within(screen.getByRole('dialog'));

        expect(dialog.getByText('This role is still assigned to users. Give them another role before deleting it.')).toBeInTheDocument();
        expect(dialog.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    });

    it('is read-only for those who may not change roles', () => {
        renderPage(RolesConfiguration, { props: readOnlyProps, shared, url: '/configuration/roles' });

        expect(screen.getByText('Define what each role can do. Changes apply immediately, no redeploy needed.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'New role' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });
});
