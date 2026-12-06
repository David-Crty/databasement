import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';

import { textField, type ConnectorProps } from '../connector-field';

export function GdriveConnector(props: ConnectorProps) {
    return (
        <div className="space-y-4">
            <Input label={__('Client ID')} placeholder={__('Google OAuth Client ID')} required {...textField(props, 'client_id')} />
            <PasswordInput
                label={__('Client Secret')}
                placeholder={props.editing ? __('Leave blank to keep current') : __('Google OAuth Client Secret')}
                required={!props.editing}
                {...textField(props, 'client_secret', { credential: true })}
            />
            <PasswordInput
                label={__('Refresh Token')}
                placeholder={props.editing ? __('Leave blank to keep current') : __('OAuth Refresh Token')}
                required={!props.editing}
                {...textField(props, 'refresh_token', { credential: true })}
            />
            <Input
                label={__('Folder ID (Optional)')}
                placeholder={__('e.g., 1aBcDeFgHiJkLmNoPqRsTuVwXyZ')}
                hint={__(
                    'The ID of a personal Google Drive folder to store backups in. Shared drives are not supported. Leave blank to use the root of the drive.',
                )}
                {...textField(props, 'folder_id')}
            />
        </div>
    );
}
