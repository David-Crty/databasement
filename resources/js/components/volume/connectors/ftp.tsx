import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';

import { checkboxField, textField, type ConnectorProps } from '../connector-field';

export function FtpConnector(props: ConnectorProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label={__('Host')} placeholder={__('e.g., ftp.example.com')} required {...textField(props, 'host')} />
                <Input label={__('Port')} placeholder="21" type="number" {...textField(props, 'port')} />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label={__('Username')} placeholder={__('e.g., backup-user')} required {...textField(props, 'username')} />
                <PasswordInput
                    label={__('Password')}
                    placeholder={props.editing ? __('Leave blank to keep current') : ''}
                    required={!props.editing}
                    {...textField(props, 'password', { credential: true })}
                />
            </div>
            <Input label={__('Root Directory')} placeholder={__('e.g., /backups')} {...textField(props, 'root')} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Checkbox label={__('Use SSL/TLS (FTPS)')} {...checkboxField(props, 'ssl')} />
                <Checkbox label={__('Passive Mode')} {...checkboxField(props, 'passive')} />
            </div>
            <Input label={__('Connection Timeout (seconds)')} placeholder="90" type="number" {...textField(props, 'timeout')} />
            {!props.locked && (
                <p className="text-sm opacity-70">
                    {__('Backups will be stored in the specified root directory on the FTP server. Enable SSL/TLS for encrypted connections (FTPS).')}
                </p>
            )}
        </div>
    );
}
