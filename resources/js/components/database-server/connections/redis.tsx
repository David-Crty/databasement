import { Checkbox } from '@/components/ui/checkbox';
import { __ } from '@/lib/i18n';

import { ClientServerConnection } from './client-server';
import type { ConnectionProps } from './connection-props';

export function RedisConnection(props: ConnectionProps) {
    return (
        <>
            <ClientServerConnection {...props} />
            <Checkbox
                label={__('Use TLS')}
                hint={__(
                    'Required for servers that only accept TLS connections, such as Amazon ElastiCache or Redis Cloud. The server certificate is not verified, and client certificates are not supported.',
                )}
                checked={props.data.ssl_enabled}
                error={props.errors.ssl_enabled}
                onChange={(checked) => props.update({ ssl_enabled: checked })}
            />
        </>
    );
}
