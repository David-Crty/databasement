import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';

import type { ConnectionProps } from './connection-props';

/**
 * Host, port and credentials: the whole connection of the client-server
 * types (MSSQL, Firebird), and the start of the others.
 */
export function ClientServerConnection({ data, errors, update, type, editing, showPort = true }: ConnectionProps & { showPort?: boolean }) {
    return (
        <>
            <div className="grid gap-4 md:grid-cols-2">
                <Input
                    label={__('Host')}
                    placeholder={__('e.g., localhost or 192.168.1.100')}
                    required
                    value={data.host}
                    error={errors.host}
                    onChange={(event) => update({ host: event.target.value })}
                />
                {showPort && (
                    <Input
                        label={__('Port')}
                        placeholder={__('e.g., 3306')}
                        type="number"
                        min="1"
                        max="65535"
                        required
                        value={data.port}
                        error={errors.port}
                        onChange={(event) => update({ port: event.target.value })}
                    />
                )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <Input
                    label={__('Username')}
                    placeholder={type.optionalCredentials ? __('Optional (for authenticated servers)') : __('Database username')}
                    required={!type.optionalCredentials}
                    autoComplete="off"
                    value={data.username}
                    error={errors.username}
                    onChange={(event) => update({ username: event.target.value })}
                />
                <PasswordInput
                    label={__('Password')}
                    placeholder={editing ? __('Leave blank to keep current') : __('Database password')}
                    required={!editing && !type.optionalCredentials}
                    autoComplete="off"
                    value={data.password}
                    error={errors.password}
                    onChange={(event) => update({ password: event.target.value })}
                />
            </div>
        </>
    );
}
