import { PencilIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy } from '@/actions/App/Http/Controllers/Web/Configuration/RoleController';
import { AbilityBadges, type AbilityBadge } from '@/components/ability-badges';
import type { AbilityGroup } from '@/components/ability-toggles';
import { CardHeading } from '@/components/card-heading';
import { RoleModal, type RoleDraft } from '@/components/configuration/role-modal';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { configurationLayout } from '@/layouts/configuration-layout';
import { __ } from '@/lib/i18n';

export interface RoleRow {
    id: number;
    name: string;
    title: string;
    builtIn: boolean;
    abilities: AbilityBadge[];
    abilityValues: string[];
    /** Distinct users holding the role, across all organizations. */
    members: number;
    can: { update: boolean; delete: boolean };
}

export interface Props {
    roles: RoleRow[];
    abilityGroups: AbilityGroup[];
    can: { create: boolean };
}

export default function RolesConfiguration({ roles, abilityGroups, can }: Props) {
    const [editing, setEditing] = useState<RoleDraft | null>(null);
    const [deleting, setDeleting] = useState<RoleRow | null>(null);
    const [processing, setProcessing] = useState(false);

    const columns: Column<RoleRow>[] = [
        {
            key: 'name',
            label: __('Role'),
            render: (role) => (
                <>
                    <div className="font-medium">{role.title}</div>
                    <div className="flex items-center gap-1 text-sm text-base-content/60">
                        <code>{role.name}</code>
                        {role.builtIn && <Badge value={__('Built-in')} className="badge-ghost whitespace-nowrap" />}
                    </div>
                </>
            ),
        },
        { key: 'abilities', label: __('Abilities'), render: (role) => <AbilityBadges abilities={role.abilities} /> },
        { key: 'members', label: __('Members'), className: 'w-28 whitespace-nowrap', render: (role) => role.members },
    ];

    return (
        <>
            <Head title={__('Configuration')} />

            <Card shadow className="min-w-0">
                <CardHeading
                    title={__('Roles')}
                    subtitle={__('Roles bundle abilities that control what users can do.')}
                    docs="user-guide/permissions"
                >
                    {can.create && (
                        <Button
                            label={__('New role')}
                            icon={PlusIcon}
                            className="btn-primary btn-sm"
                            onClick={() => setEditing({ id: null, title: '', abilityValues: [] })}
                        />
                    )}
                </CardHeading>

                <DataTable
                    columns={columns}
                    rows={roles}
                    rowKey={(role) => role.id}
                    empty={__('No roles yet.')}
                    actions={(role) => (
                        <div className="flex flex-nowrap justify-end gap-1">
                            {role.can.update && (
                                <Button icon={PencilIcon} tooltip={__('Edit')} className="btn-ghost btn-xs" onClick={() => setEditing(role)} />
                            )}
                            {role.can.delete && (
                                <Button
                                    icon={TrashIcon}
                                    tooltip={__('Delete')}
                                    className="btn-ghost text-error btn-xs"
                                    onClick={() => setDeleting(role)}
                                />
                            )}
                        </div>
                    )}
                />
            </Card>

            {editing && <RoleModal role={editing} abilityGroups={abilityGroups} onClose={() => setEditing(null)} />}

            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete role')}
                message={__('Are you sure you want to delete this role? This action cannot be undone.')}
                blockedReason={
                    deleting && deleting.members > 0
                        ? __('This role is still assigned to users. Give them another role before deleting it.')
                        : undefined
                }
                processing={processing}
                onConfirm={() =>
                    deleting &&
                    router.visit(destroy(deleting.id), {
                        preserveScroll: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => {
                            setProcessing(false);
                            setDeleting(null);
                        },
                    })
                }
                onClose={() => setDeleting(null)}
            />
        </>
    );
}

RolesConfiguration.layout = configurationLayout<Props>(() => __('Define what each role can do. Changes apply immediately, no redeploy needed.'));
