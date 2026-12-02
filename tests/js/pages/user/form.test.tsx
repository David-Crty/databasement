import { screen, within } from '@testing-library/react';

import { props as createProps, shared } from '@tests/fixtures/user/create/default';
import { props as superAdminCreateProps } from '@tests/fixtures/user/create/super-admin';
import { props as editProps } from '@tests/fixtures/user/edit/default';
import { lastVisit, renderPage } from '@tests/render-page';
import UserCreate from '@/pages/user/create';
import UserEdit from '@/pages/user/edit';

describe('user form', () => {
    it('invites a user with a role and direct abilities', async () => {
        const { user, visit } = renderPage(UserCreate, { props: createProps, shared, url: '/users/create' });

        expect(screen.queryByRole('checkbox', { name: /Super Admin/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('radio', { name: /Add existing user/ })).not.toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'Name' }), 'New User');
        await user.type(screen.getByRole('textbox', { name: 'Email' }), 'new@example.com');
        await user.click(screen.getByRole('radio', { name: /Operator/ }));
        await user.click(screen.getByText('Additional abilities'));
        await user.click(screen.getByRole('checkbox', { name: /Use Adminer/ }));
        await user.click(screen.getByRole('button', { name: 'Invite User' }));

        expect(lastVisit(visit)).toEqual({
            url: '/users',
            method: 'post',
            data: { name: 'New User', email: 'new@example.com', role: 'operator', abilities: ['use-adminer'], super_admin: false },
        });
    });

    it('shows each role with the abilities it grants', async () => {
        const { user } = renderPage(UserCreate, { props: createProps, shared, url: '/users/create' });

        const admin = within(screen.getByRole('radio', { name: /Admin/ }).closest('label')!);
        expect(admin.getByText('Run backups')).toBeInTheDocument();
        expect(admin.queryByText('Manage users')).not.toBeInTheDocument();

        await user.click(admin.getByRole('button', { name: /more/ }));
        expect(admin.getByText('Manage users')).toBeInTheDocument();
        expect(admin.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
    });

    it('lets a super admin grant the flag, or add an existing user', async () => {
        const { user, visit } = renderPage(UserCreate, { props: superAdminCreateProps, shared, url: '/users/create' });

        expect(screen.getByRole('checkbox', { name: /Super Admin/ })).toBeInTheDocument();

        await user.click(screen.getByRole('radio', { name: /Add existing user/ }));
        await user.selectOptions(screen.getByRole('combobox', { name: 'User' }), String(superAdminCreateProps.availableUsers[0]!.value));
        await user.click(screen.getByRole('radio', { name: /Viewer/ }));
        await user.click(screen.getByRole('button', { name: 'Add to Organization' }));

        expect(lastVisit(visit)).toEqual({
            url: '/user-memberships',
            method: 'post',
            data: { user_id: String(superAdminCreateProps.availableUsers[0]!.value), role: 'viewer' },
        });
    });

    it('edits a user from their role and direct abilities, showing their status', async () => {
        const { user, visit } = renderPage(UserEdit, { props: editProps, shared, url: `/users/${editProps.user.id}/edit` });

        expect(screen.getByRole('radio', { name: /Member/ })).toBeChecked();
        expect(screen.getByRole('checkbox', { name: /Manage agents/ })).toBeChecked();
        expect(screen.getByText(/^Joined /)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Save Changes' }));

        expect(lastVisit(visit)).toEqual(
            expect.objectContaining({
                url: `/users/${editProps.user.id}`,
                method: 'put',
                data: expect.objectContaining({ abilities: ['manage-agents'] }),
            }),
        );
    });

    it("locks an SSO user's email, and says when the invitation is pending", () => {
        renderPage(UserEdit, {
            props: { ...editProps, user: { ...editProps.user, isOAuth: true, active: false } },
            shared,
            url: '/users/1/edit',
        });

        expect(screen.getByRole('textbox', { name: 'Email' })).toBeDisabled();
        expect(screen.getByText('Email cannot be changed for SSO/OAuth users.')).toBeInTheDocument();
        expect(screen.getByText('Invitation sent, awaiting registration')).toBeInTheDocument();
    });
});
