import { useEffect, useState } from 'react';

import { show as connectionStatus } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerConnectionStatusController';
import { useJsonAction } from '@/hooks/use-json-action';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/** `DatabaseServerQuery::connectionStatus()`. */
export interface ConnectionStatus {
    success: boolean;
    message: string;
}

/**
 * The dot on a server's logo: pulsing while the connection is being checked,
 * green or red with the outcome as its label.
 */
export function ConnectionStatusDot({ status }: { status: ConnectionStatus | undefined }) {
    if (!status) {
        return (
            <span title={__('Checking connection')} className="block size-2.5 animate-ping rounded-full bg-base-content/20 ring-2 ring-base-100" />
        );
    }

    return (
        <span
            role="img"
            aria-label={status.message}
            title={status.message}
            className={cn('block size-2.5 rounded-full ring-2 ring-base-100', status.success ? 'bg-success' : 'bg-error')}
        />
    );
}

/**
 * The connection dot of a row of the servers list, which asks on its own so
 * the rows' checks run side by side.
 */
export function ServerConnectionStatus({ serverId }: { serverId: string }) {
    const check = useJsonAction<Record<string, never>, ConnectionStatus>();
    const [status, setStatus] = useState<ConnectionStatus>();

    useEffect(() => {
        let current = true;
        const report = (result: ConnectionStatus) => current && setStatus(result);

        check
            .run({}, { route: connectionStatus(serverId), onSuccess: report })
            .catch(() => report({ success: false, message: __('Connection failed') }));

        return () => {
            current = false;
        };
        // One check per server shown; `check` changes on every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serverId]);

    return <ConnectionStatusDot status={status} />;
}
