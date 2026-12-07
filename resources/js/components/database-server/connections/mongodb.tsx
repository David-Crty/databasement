import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';

import { ClientServerConnection } from './client-server';
import type { ConnectionProps } from './connection-props';

export function MongodbConnection(props: ConnectionProps) {
    const { data, errors, update } = props;

    return (
        <>
            {/* SRV connections resolve host and port from DNS, so the port is hidden. */}
            <ClientServerConnection {...props} showPort={!data.srv_enabled} />
            <Input
                label={__('Authentication Database')}
                placeholder="admin"
                hint={__('The database used to authenticate credentials')}
                value={data.auth_source}
                error={errors.auth_source}
                onChange={(event) => update({ auth_source: event.target.value })}
            />
            <Checkbox
                label={__('Use DNS Seed List (SRV)')}
                hint={__('For MongoDB Atlas and clusters using mongodb+srv connection strings. The port is resolved from DNS.')}
                checked={data.srv_enabled}
                error={errors.srv_enabled}
                onChange={(checked) => update(checked ? { srv_enabled: true, port: '' } : { srv_enabled: false })}
            />
            <div>
                <Input
                    label={__('Connection Options')}
                    placeholder="tls=true&replicaSet=rs0&retryWrites=true"
                    hint={__(
                        'Optional. key=value parameters for the connection string — set TLS, replica set and anything else here (e.g. tls=true, replicaSet=rs0).',
                    )}
                    value={data.connection_options}
                    error={errors.connection_options}
                    onChange={(event) => update({ connection_options: event.target.value })}
                />
                <a
                    href="https://www.mongodb.com/docs/manual/reference/connection-string-options/"
                    target="_blank"
                    rel="noopener"
                    className="link text-xs link-primary"
                >
                    {__('MongoDB connection string options reference')}
                </a>
            </div>
        </>
    );
}
