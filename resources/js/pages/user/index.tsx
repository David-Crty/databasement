import {
    ClipboardDocumentIcon,
    InformationCircleIcon,
    PencilIcon,
    PlusIcon,
    StarIcon,
    TrashIcon,
    UserGroupIcon,
    UserMinusIcon,
} from '@heroicons/react/24/outline';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/User/UserController';
import { show as invitationLink } from '@/actions/App/Http/Controllers/Web/User/UserInvitationLinkController';
import { destroy as removeMember } from '@/actions/App/Http/Controllers/Web/User/UserMembershipController';
import { IndexHeader } from '@/components/index-header';
import { InvitationLinkModal } from '@/components/invitation-link-modal';
import type { RoleOption } from '@/components/user/role-cards';
import { UserStatusBadge } from '@/components/user-status-badge';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Select, type SelectOption } from '@/components/ui/select';
import { useFlashedValue } from '@/hooks/use-flashed-value';
import { useIndexFilters } from '@/hooks/use-index-filters';
import { useJsonAction } from '@/hooks/use-json-action';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { create, edit } from '@/routes/users';
import type { IndexFilters, Paginated } from '@/types';

export interface UserRow {
    id: number;
    name: string;
    email: string;
    isCurrentUser: boolean;
    isOAuth: boolean;
    isSuperAdmin: boolean;
    role: string | null;
    active: boolean;
    createdAt: string | null;
    createdAgo: string | null;
    /** Why the user cannot be deleted, when the policy alone allows it. */
    deleteBlockedReason: string | null;
    removeBlockedReason: string | null;
    can: { copyInvitationLink: boolean; update: boolean; removeFromOrganization: boolean; delete: boolean };
}

type Filters = { search: string; role: string; status: string };

export interface Props {
    users: Paginated<UserRow>;
    filters: IndexFilters<Filters>;
    roleOptions: RoleOption[];
    statusOptions: SelectOption[];
    can: { create: boolean };
}

export default function UserIndex({ users, filters, roleOptions, statusOptions, can }: Props) {
    const { values, hasFilters, set, sort, toggleSort, clear } = useIndexFilters(filters, ['users']);
    const [deleting, setDeleting] = useState<UserRow | null>(null);
    const [removing, setRemoving] = useState<UserRow | null>(null);
    const [processing, setProcessing] = useState(false);
    const [createdLink, dismissCreatedLink] = useFlashedValue('invitationUrl');
    const [copiedLink, setCopiedLink] = useState<string | null>(null);
    const fetchLink = useJsonAction<Record<string, never>, { url: string }>();

    const columns: Column<UserRow>[] = [
        {
            key: 'name',
            label: __('Name'),
            sortable: true,
            className: 'w-64',
            render: (user) => (
                <div className="flex items-center gap-2">
                    <div className="table-cell-primary">{user.name}</div>
                    {user.isCurrentUser && <span className="text-xs text-base-content/50">{__('(You)')}</span>}
                    {user.isOAuth && <Badge value="OAuth" className="badge-ghost" />}
                </div>
            ),
        },
        { key: 'email', label: __('Email'), sortable: true, render: (user) => user.email },
        {
            key: 'role',
            label: __('Role'),
            className: 'w-32',
            render: (user) => (
                <div className="flex flex-wrap items-center gap-1">
                    {user.isSuperAdmin && <Badge value={__('Super Admin')} icon={StarIcon} className="whitespace-nowrap badge-warning" />}
                    {user.role && <Badge value={user.role} icon={UserGroupIcon} className="badge-neutral" />}
                </div>
            ),
        },
        { key: 'status', label: __('Status'), className: 'w-32', render: (user) => <UserStatusBadge active={user.active} /> },
        {
            key: 'created_at',
            label: __('Created'),
            sortable: true,
            className: 'w-40',
            render: (user) => (
                <>
                    <div className="table-cell-primary">{user.createdAt}</div>
                    <div className="text-sm text-base-content/70">{user.createdAgo}</div>
                </>
            ),
        },
    ];

    const visit = (route: Parameters<typeof router.visit>[0], done: () => void, block: (reason: string) => void) =>
        router.visit(route, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: done,
            onError: (errors) => (errors.user ? block(errors.user) : done()),
            onFinish: () => setProcessing(false),
        });

    const filterSelects = (className: string) => (
        <>
            <Select
                aria-label={__('Role')}
                placeholder={__('All Roles')}
                options={roleOptions}
                value={values.role}
                onChange={(event) => set('role', event.target.value)}
                className={className}
                selectClassName="select-sm"
            />
            <Select
                aria-label={__('Status')}
                placeholder={__('All Status')}
                options={statusOptions}
                value={values.status}
                onChange={(event) => set('status', event.target.value)}
                className={className}
                selectClassName="select-sm"
            />
        </>
    );

    return (
        <>
            <Head title={__('Users')} />

            <IndexHeader
                title={__('Users')}
                search={values.search}
                onSearch={(value) => set('search', value)}
                onClear={clear}
                below={<div className="mb-4 grid grid-cols-2 gap-2 sm:hidden">{filterSelects('w-full')}</div>}
            >
                <div className="hidden items-center gap-2 sm:flex">{filterSelects('w-32')}</div>
                {can.create && <Button label={__('Add User')} href={create.url()} icon={PlusIcon} className="btn-primary btn-sm" />}
            </IndexHeader>

            <Card shadow>
                <DataTable
                    columns={columns}
                    rows={users}
                    rowKey={(user) => user.id}
                    sort={sort}
                    onSort={toggleSort}
                    only={['users']}
                    empty={hasFilters ? __('No users found matching your filters.') : __('No users yet.')}
                    actions={(user) => (
                        <div className="flex justify-end gap-2">
                            {user.can.copyInvitationLink && (
                                <Button
                                    icon={ClipboardDocumentIcon}
                                    tooltip={__('Copy Invitation Link')}
                                    className="btn-ghost text-info btn-sm"
                                    onClick={() =>
                                        fetchLink.run({}, { route: invitationLink(user.id), onSuccess: (result) => setCopiedLink(result.url) })
                                    }
                                />
                            )}
                            {user.can.update && (
                                <Button
                                    icon={PencilIcon}
                                    href={edit.url(user.id)}
                                    tooltip={__('Edit')}
                                    aria-label={__('Edit')}
                                    className="btn-ghost btn-sm"
                                />
                            )}
                            {user.can.removeFromOrganization && (
                                <Button
                                    icon={UserMinusIcon}
                                    tooltip={__('Remove from organization')}
                                    className="btn-ghost text-warning btn-sm"
                                    onClick={() => setRemoving(user)}
                                />
                            )}
                            {user.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-sm"
                                    onClick={() => setDeleting(user)}
                                />
                            )}
                        </div>
                    )}
                />
            </Card>

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete User')}
                message={__('Are you sure you want to delete this user? This action cannot be undone.')}
                blockedReason={deleting?.deleteBlockedReason ?? undefined}
                processing={processing}
                onConfirm={() =>
                    deleting &&
                    visit(
                        destroy(deleting.id),
                        () => setDeleting(null),
                        (reason) => setDeleting({ ...deleting, deleteBlockedReason: reason }),
                    )
                }
                onClose={() => setDeleting(null)}
            >
                <Alert icon={InformationCircleIcon} className="mt-4 alert-info">
                    <span
                        dangerouslySetInnerHTML={{
                            __html: __(
                                'Database servers, backups, snapshots, and other resources created by this user <strong>WILL NOT</strong> be deleted and will remain accessible.',
                            ),
                        }}
                    />
                </Alert>
            </DeleteConfirmationModal>

            <ConfirmModal
                open={removing !== null}
                title={__('Remove User from Organization')}
                message={__(
                    'Are you sure you want to remove this user from the current organization? The user will retain access to other organizations they belong to.',
                )}
                confirmLabel={__('Remove')}
                confirmClassName="btn-warning"
                blockedReason={removing?.removeBlockedReason ?? undefined}
                processing={processing}
                onConfirm={() =>
                    removing &&
                    visit(
                        removeMember(removing.id),
                        () => setRemoving(null),
                        (reason) => setRemoving({ ...removing, removeBlockedReason: reason }),
                    )
                }
                onClose={() => setRemoving(null)}
            />

            <InvitationLinkModal
                url={createdLink}
                title={__('User Created Successfully')}
                message={__(
                    'The user has been created. Copy the invitation link below and send it to the user so they can set their password and complete registration.',
                )}
                onClose={dismissCreatedLink}
            />

            <InvitationLinkModal
                url={copiedLink}
                title={__('Invitation Link')}
                message={__('Copy this link and send it to the user so they can complete their registration.')}
                doneLabel={__('Close')}
                onClose={() => setCopiedLink(null)}
            />
        </>
    );
}

UserIndex.layout = AppLayout;
