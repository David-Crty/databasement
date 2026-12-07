import { AgentStatusIndicator } from '@/components/agent-status-indicator';
import { Select } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { __ } from '@/lib/i18n';

import type { AgentOption, SectionProps, VolumeOption } from './types';
import { Badge } from '@/components/ui/badge';

interface AgentSectionProps extends SectionProps {
    agents: AgentOption[];
    volumes: VolumeOption[];
}

/**
 * "Use a remote agent": the server is backed up by an agent inside its
 * network. Local volumes cannot be reached from there, so turning it on drops
 * them from the backup configurations.
 */
export function AgentSection({ data, errors, update, agents, volumes }: AgentSectionProps) {
    if (agents.length === 0 && !data.agent_id) {
        return null;
    }

    const selected = data.use_agent ? agents.find((agent) => agent.value === data.agent_id) : undefined;

    const toggle = (useAgent: boolean) => {
        if (!useAgent) {
            update({ use_agent: false, agent_id: null });

            return;
        }

        const local = new Set(volumes.filter((volume) => volume.local).map((volume) => volume.value));
        update({
            use_agent: true,
            backups: data.backups.map((backup) => ({ ...backup, volume_ids: backup.volume_ids.filter((id) => !local.has(id)) })),
        });
    };

    return (
        <div className="rounded-lg border border-base-300 bg-base-200">
            <div className="p-4">
                <Toggle
                    className="toggle-primary"
                    label={
                        <span className="flex flex-wrap items-center gap-2">
                            {__('Use a remote agent')}
                            <Badge value={__('Optional')} className="badge-ghost font-normal text-base-content/50" />
                        </span>
                    }
                    hint={__('Route backups through an agent installed on a server inside your private network or behind a firewall.')}
                    checked={data.use_agent}
                    onChange={toggle}
                />
            </div>

            {data.use_agent && (
                <div className="space-y-3 rounded-b-lg border-t border-base-300 bg-base-100 p-4">
                    <Select
                        label={__('Agent')}
                        options={agents}
                        placeholder={__('Select an agent')}
                        value={data.agent_id ?? ''}
                        error={errors.agent_id}
                        onChange={(event) => update({ agent_id: event.target.value || null })}
                    />

                    {selected && (
                        <div className="flex items-center gap-2 text-sm">
                            <AgentStatusIndicator status={selected.status} />
                            {selected.lastHeartbeat && (
                                <span className="text-base-content/70">{__('Last heartbeat :time', { time: selected.lastHeartbeat })}</span>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
