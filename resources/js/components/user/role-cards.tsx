import { AbilityBadges, type AbilityBadge } from '@/components/ability-badges';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { __ } from '@/lib/i18n';

export interface RoleOption {
    value: string;
    label: string;
    abilities: AbilityBadge[];
}

/**
 * The role picker of the invite, edit and "add existing user" forms, each
 * role with the abilities it grants.
 */
export function RoleCards({
    roles,
    value,
    onChange,
    error,
}: {
    roles: RoleOption[];
    value: string;
    onChange: (role: string) => void;
    error?: string;
}) {
    return (
        <div>
            <div className="label-text label mb-2 font-semibold">{__('Role in current organization')}</div>
            <RadioCardGroup label={__('Role in current organization')} className="grid-cols-1">
                {roles.map((role) => (
                    <RadioCard
                        key={role.value}
                        name="role"
                        value={role.value}
                        label={role.label}
                        checked={value === role.value}
                        horizontal
                        onChange={onChange}
                    >
                        <AbilityBadges abilities={role.abilities} />
                    </RadioCard>
                ))}
            </RadioCardGroup>
            {error && <div className="mt-1 text-sm text-error">{error}</div>}
        </div>
    );
}
