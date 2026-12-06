import { Checkbox } from '@/components/ui/checkbox';

export interface AbilityOption {
    value: string;
    label: string;
    description: string;
}

export interface AbilityGroup {
    label: string;
    abilities: AbilityOption[];
}

interface AbilityTogglesProps {
    /** As `AbilityResource::groups()` sends them. */
    groups: AbilityGroup[];
    selected: string[];
    onChange: (selected: string[]) => void;
    disabled?: boolean;
}

/**
 * The grouped ability checkboxes: a role's abilities, a user's direct
 * abilities, a token's scope.
 */
export function AbilityToggles({ groups, selected, onChange, disabled = false }: AbilityTogglesProps) {
    const toggle = (value: string, checked: boolean) =>
        onChange(checked ? [...selected.filter((ability) => ability !== value), value] : selected.filter((ability) => ability !== value));

    return (
        <div className="space-y-4">
            {groups.map((group) => (
                <div key={group.label} role="group" aria-label={group.label}>
                    <div className="mb-2 text-xs font-semibold tracking-wide text-base-content/50 uppercase">{group.label}</div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {group.abilities.map((ability) => (
                            <Checkbox
                                key={ability.value}
                                label={ability.label}
                                hint={ability.description}
                                checked={selected.includes(ability.value)}
                                disabled={disabled}
                                onChange={(checked) => toggle(ability.value, checked)}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
