import type { SVGProps } from 'react';

import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import type { IconComponent } from '@/components/ui/icon';
import { __ } from '@/lib/i18n';

import type { ConnectionPayload } from './connection-payload';
import { ConnectionTestPanel, type ConnectionTestResult } from './connection-test-panel';
import { CONNECTIONS } from './connections';
import { DumpConfig } from './dump-config';
import { FormSection } from './form-section';
import { SshTunnelSection } from './ssh-tunnel-section';
import type { DatabaseTypeOption, FormErrors, SectionProps, ServerFormData, SshConfigOption } from './types';

interface ConnectionSectionProps extends SectionProps {
    types: DatabaseTypeOption[];
    sshConfigs: SshConfigOption[];
    editing: boolean;
    hasAgent: boolean;
    payload: () => ConnectionPayload;
    testResult: ConnectionTestResult | null;
    onTestResult: (result: ConnectionTestResult | null) => void;
    onValidationError: (errors: FormErrors) => void;
}

const TYPE_ICONS = new Map<DatabaseTypeValue, IconComponent>();

/**
 * The logo of a type as an icon component, made once per type so the cards
 * keep it across renders.
 */
function typeIcon(type: DatabaseTypeValue): IconComponent {
    let icon = TYPE_ICONS.get(type);

    if (!icon) {
        icon = function TypeIcon({ className }: SVGProps<SVGSVGElement>) {
            return <DatabaseTypeIcon type={type} className={className} />;
        };
        TYPE_ICONS.set(type, icon);
    }

    return icon;
}

/**
 * The database type, how the app reaches it (directly or through SSH), its
 * type-specific fields, the dump options, and "Test Connection".
 */
export function ConnectionSection(props: ConnectionSectionProps) {
    const { data, update, types, sshConfigs, editing, hasAgent, payload, testResult, onTestResult, onValidationError } = props;
    const selected = types.find((type) => type.value === data.database_type);

    const selectType = (value: string) => {
        const next = types.find((type) => type.value === value);

        if (!next) {
            return;
        }

        const patch: Partial<ServerFormData> = { database_type: next.value };
        const fields = data as unknown as Record<string, unknown>;

        // Only a port still at some type's default follows the new type.
        if (types.some((type) => String(type.defaultPort) === data.port)) {
            patch.port = String(next.defaultPort);
        }

        for (const { field, value } of next.defaults) {
            if (fields[field] === '') {
                Object.assign(patch, { [field]: value });
            }
        }

        // Path-based types need a path row on each card to type into.
        if (next.identifiesDatabasesByPath) {
            patch.backups = data.backups.map((backup) => (backup.database_names.length === 0 ? { ...backup, database_names: [''] } : backup));
        }

        update(patch);
    };

    const Connection = selected ? CONNECTIONS[selected.value] : null;

    return (
        <FormSection step={2} title={__('Connection Details')}>
            <div className="space-y-4">
                <div>
                    <div className="label-text label mb-2 font-semibold">{__('Database Type')}</div>
                    <RadioCardGroup label={__('Database Type')} className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
                        {types.map((type) => (
                            <RadioCard
                                key={type.value}
                                name="database_type"
                                value={type.value}
                                label={type.label}
                                icon={typeIcon(type.value)}
                                checked={data.database_type === type.value}
                                onChange={selectType}
                            />
                        ))}
                    </RadioCardGroup>
                    {props.errors.database_type && <p className="mt-1 text-sm text-error">{props.errors.database_type}</p>}
                </div>

                {selected && Connection && (
                    <>
                        <SshTunnelSection
                            {...props}
                            sftp={selected.value === 'sqlite'}
                            sshConfigs={sshConfigs}
                            editing={editing}
                            payload={payload}
                            onValidationError={onValidationError}
                        />
                        <Connection {...props} type={selected} editing={editing} />
                        {selected.supportsDumpFlags && <DumpConfig {...props} type={selected} payload={payload} />}
                        <ConnectionTestPanel
                            payload={payload}
                            result={testResult}
                            onResult={onTestResult}
                            onValidationError={onValidationError}
                            hasAgent={hasAgent}
                        />
                    </>
                )}
            </div>
        </FormSection>
    );
}
