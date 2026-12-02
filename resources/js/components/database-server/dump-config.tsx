import { CommandLineIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';

import { store as previewDump } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DumpCommandPreviewController';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapse } from '@/components/ui/collapse';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';

import type { ConnectionPayload } from './connection-payload';
import type { DatabaseTypeOption, SectionProps } from './types';

const PREVIEW_DEBOUNCE_MS = 300;

interface DumpConfigProps extends SectionProps {
    type: DatabaseTypeOption;
    payload: () => ConnectionPayload;
}

/**
 * The dump options of the type and a preview of the command they give,
 * computed by the server while the section is open.
 */
export function DumpConfig({ data, errors, update, type, payload }: DumpConfigProps) {
    const [open, setOpen] = useState(() => data.dump_flags !== '' || data.dump_format === 'custom' || data.dump_privileges);
    const [initiallyOpen] = useState(open);
    const [command, setCommand] = useState('');
    const preview = useJsonAction<ConnectionPayload, { command: string }>(previewDump());
    const run = useRef(preview.run);
    const request = JSON.stringify(payload());

    useEffect(() => {
        run.current = preview.run;
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        let current = true;
        const timer = window.setTimeout(() => {
            run.current(JSON.parse(request) as ConnectionPayload, { onSuccess: (result) => current && setCommand(result.command) }).catch(
                () => undefined,
            );
        }, PREVIEW_DEBOUNCE_MS);

        return () => {
            current = false;
            window.clearTimeout(timer);
        };
    }, [open, request]);

    const isPostgres = type.value === 'postgres';

    return (
        <Collapse
            className="mt-2"
            defaultOpen={initiallyOpen}
            onToggle={setOpen}
            contentClassName="space-y-3"
            heading={
                <>
                    <CommandLineIcon className="h-4 w-4" aria-hidden="true" />
                    {__('Dump Command Configuration')}
                </>
            }
        >
            {isPostgres && (
                <>
                    <Select
                        label={__('Dump Format')}
                        hint={__('Custom format enables pg_restore parallel and selective restores. Defaults to plain SQL.')}
                        options={[
                            { value: 'plain', label: __('Plain SQL (psql -f)') },
                            { value: 'custom', label: __('Custom (pg_restore)') },
                        ]}
                        value={data.dump_format}
                        error={errors.dump_format}
                        onChange={(event) => update({ dump_format: event.target.value })}
                    />
                    {data.dump_format === 'custom' && (
                        <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                            {__(
                                'Custom format archives are version-sensitive: the target restore server must be no older than this one. Restores run with 4 parallel pg_restore workers.',
                            )}
                        </Alert>
                    )}
                    <Checkbox
                        label={__('Backup ownership and privilege information (less portable)')}
                        hint={__(
                            'Keeps OWNER and GRANT/REVOKE statements in the dump instead of stripping them with --no-owner and --no-privileges. Every role referenced by the dump must exist on the restore target, otherwise the restore will report errors.',
                        )}
                        checked={data.dump_privileges}
                        error={errors.dump_privileges}
                        onChange={(checked) => update({ dump_privileges: checked })}
                    />
                </>
            )}

            <Input
                label={__('Extra Dump Flags')}
                placeholder={__('e.g., --no-tablespaces --verbose')}
                hint={__('Additional flags appended to the dump command')}
                value={data.dump_flags}
                error={errors.dump_flags}
                onChange={(event) => update({ dump_flags: event.target.value })}
            />

            {command !== '' && (
                <>
                    <Badge value={__('Command preview')} className="badge-primary" />
                    <div className="mockup-code text-xs">
                        <pre data-prefix="$">
                            <code>{command}</code>
                        </pre>
                    </div>
                </>
            )}
        </Collapse>
    );
}
