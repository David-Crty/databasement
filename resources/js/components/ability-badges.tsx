import { useState } from 'react';

import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

export interface AbilityBadge {
    value: string;
    label: string;
}

interface AbilityBadgesProps {
    /** In display order, as `AbilityResource::badges()` sends them. */
    abilities: AbilityBadge[];
    /** How many show before the rest collapse behind "+N more". */
    visible?: number;
    /** Shown when the list is empty. */
    empty?: string;
    className?: string;
}

export function AbilityBadges({ abilities, visible = 4, empty, className }: AbilityBadgesProps) {
    const [expanded, setExpanded] = useState(false);

    if (abilities.length === 0) {
        return <span className="text-sm text-base-content/50 italic">{empty ?? __('No abilities')}</span>;
    }

    const hidden = abilities.length - visible;
    const shown = expanded ? abilities : abilities.slice(0, visible);

    return (
        <div className={cn('flex flex-wrap items-center gap-1', className)}>
            {shown.map((ability) => (
                <span key={ability.value} className="badge badge-ghost badge-sm whitespace-nowrap">
                    {ability.label}
                </span>
            ))}

            {hidden > 0 && (
                <button
                    type="button"
                    className="badge cursor-pointer badge-ghost badge-sm whitespace-nowrap hover:bg-base-300"
                    onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setExpanded(!expanded);
                    }}
                >
                    {expanded ? __('Show less') : `+${hidden} ${__('more')}`}
                </button>
            )}
        </div>
    );
}
