import { Checkbox } from '@/components/ui/checkbox';
import { __ } from '@/lib/i18n';

import { ClientServerConnection } from './client-server';
import type { ConnectionProps } from './connection-props';

export function MysqlConnection(props: ConnectionProps) {
    return (
        <>
            <ClientServerConnection {...props} />
            <Checkbox
                label={__('Use SSL')}
                hint={__(
                    'Required for servers that enforce TLS, such as Amazon RDS with require_secure_transport. The server certificate is not verified.',
                )}
                checked={props.data.ssl_enabled}
                error={props.errors.ssl_enabled}
                onChange={(checked) => props.update({ ssl_enabled: checked })}
            />
        </>
    );
}
