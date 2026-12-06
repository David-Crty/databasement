import { Input } from '@/components/ui/input';
import { __ } from '@/lib/i18n';

import { textField, type ConnectorProps } from '../connector-field';

export function LocalConnector(props: ConnectorProps) {
    return (
        <div className="space-y-4">
            <Input label={__('Path')} placeholder={__('e.g., /var/backups or /mnt/backup-storage')} required {...textField(props, 'path')} />
            {!props.locked && (
                <p className="text-sm opacity-70">{__('Specify the absolute path where backups will be stored on the local filesystem.')}</p>
            )}
        </div>
    );
}
