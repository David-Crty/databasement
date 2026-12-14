import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';

import { textField, type ConnectorProps } from '../connector-field';

export function AzureConnector(props: ConnectorProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label={__('Storage Account Name')} placeholder={__('e.g., mystorageaccount')} required {...textField(props, 'account_name')} />
                <PasswordInput
                    label={__('Account Key')}
                    placeholder={props.editing ? __('Leave blank to keep current') : ''}
                    required={!props.editing}
                    {...textField(props, 'account_key', { credential: true })}
                />
            </div>
            <Input label={__('Container Name')} placeholder={__('e.g., backups')} required {...textField(props, 'container')} />
            <Input
                label={__('Prefix (Optional)')}
                placeholder={__('e.g., backups/production/')}
                hint={__('The prefix is prepended to all backup file paths in the container.')}
                {...textField(props, 'prefix')}
            />
            <Input
                label={__('Endpoint Suffix')}
                placeholder="core.windows.net"
                hint={__('Change only for sovereign clouds (e.g., core.usgovcloudapi.net, core.chinacloudapi.cn).')}
                {...textField(props, 'endpoint_suffix')}
            />
            <Input
                label={__('Custom Blob Endpoint')}
                placeholder="https://gateway.example.com/account"
                hint={__('For Azure-compatible storage (Azurite emulator, self-hosted gateways). Overrides the endpoint suffix.')}
                {...textField(props, 'endpoint')}
            />
            {!props.locked && (
                <p className="text-sm opacity-70">
                    {__(
                        'Backups will be stored as blobs in the specified container. The account key can be found under Access keys in your Azure Storage account.',
                    )}
                </p>
            )}
        </div>
    );
}
