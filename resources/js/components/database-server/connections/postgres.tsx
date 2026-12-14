import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';

import { ClientServerConnection } from './client-server';
import type { ConnectionProps } from './connection-props';

export function PostgresConnection(props: ConnectionProps) {
    const { data, errors, update } = props;

    return (
        <>
            <ClientServerConnection {...props} />
            <div className="grid gap-4 md:grid-cols-2 md:items-start">
                <div className="md:mt-9">
                    <Checkbox
                        label={__('Use SSL')}
                        hint={__(
                            'Forces TLS (sslmode=require) for servers that enforce encrypted connections, such as Neon or Amazon RDS. The server certificate is not verified.',
                        )}
                        checked={data.ssl_enabled}
                        error={errors.ssl_enabled}
                        onChange={(checked) => update({ ssl_enabled: checked })}
                    />
                </div>
                <Input
                    label={__('Connection database')}
                    placeholder="postgres"
                    hint={__('Opened to test the connection and list databases.')}
                    value={data.connection_database}
                    error={errors.connection_database}
                    onChange={(event) => update({ connection_database: event.target.value })}
                />
            </div>
        </>
    );
}
