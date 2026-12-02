import { BuildingOfficeIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';

import { update } from '@/actions/App/Http/Controllers/Web/Organization/CurrentOrganizationController';
import type { OrganizationOption } from '@/types';

interface OrganizationSwitcherProps {
    current: OrganizationOption;
    organizations: OrganizationOption[];
    /** The sidebar is collapsed to icons: clicking expands it. */
    onExpand: () => void;
}

export function OrganizationSwitcher({ current, organizations, onExpand }: OrganizationSwitcherProps) {
    return (
        <div>
            <div className="hidden-when-collapsed">
                <label className="select w-full select-sm">
                    <BuildingOfficeIcon className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                    <select
                        aria-label={current.name}
                        value={current.id}
                        onChange={(event) => router.visit(update(), { data: { organization_id: event.target.value } })}
                    >
                        {organizations.map((organization) => (
                            <option key={organization.id} value={organization.id}>
                                {organization.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <div className="display-when-collapsed hidden">
                <button type="button" className="btn btn-square btn-ghost btn-sm" aria-label={current.name} title={current.name} onClick={onExpand}>
                    <BuildingOfficeIcon className="h-5 w-5" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}
