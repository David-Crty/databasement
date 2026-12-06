import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';

import { textField, type ConnectorProps } from '../connector-field';

export function SmbConnector(props: ConnectorProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label={__('Host')} placeholder={__('e.g., fileserver.example.com')} required {...textField(props, 'host')} />
                <Input label={__('Share')} placeholder={__('e.g., backups')} required {...textField(props, 'share')} />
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label={__('Domain / Workgroup')} placeholder="WORKGROUP" {...textField(props, 'domain')} />
                <Input label={__('Root Directory')} placeholder={__('e.g., /databasement')} {...textField(props, 'root')} />
            </div>
            {!props.locked && (
                <p className="text-sm opacity-70">{__('Backups will be stored in the specified root directory inside the SMB share.')}</p>
            )}
        </div>
    );
}
