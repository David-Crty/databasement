import { ChevronRightIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { __ } from '@/lib/i18n';

import { checkboxField, textField, type ConnectorProps } from '../connector-field';

export function S3Connector(props: ConnectorProps) {
    return (
        <div className="space-y-4">
            <Input label={__('S3 Bucket Name')} placeholder={__('e.g., my-backup-bucket')} required {...textField(props, 'bucket')} />
            <Input
                label={__('Prefix (Optional)')}
                placeholder={__('e.g., backups/production/')}
                hint={__('The prefix is prepended to all backup file paths in the S3 bucket.')}
                {...textField(props, 'prefix')}
            />
            <Input
                label={__('AWS Region')}
                placeholder="us-east-1"
                hint={__('The AWS region where your S3 bucket is located.')}
                required
                {...textField(props, 'region')}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input label={__('Access Key ID')} placeholder={__('Optional')} {...textField(props, 'access_key_id', { credential: true })} />
                <PasswordInput
                    label={__('Secret Access Key')}
                    placeholder={props.editing ? __('Leave blank to keep current') : __('Optional')}
                    {...textField(props, 'secret_access_key', { credential: true })}
                />
            </div>

            {!props.locked && (
                <Alert icon={InformationCircleIcon} className="alert-info">
                    {__(
                        'Credentials are optional. When left blank, the AWS SDK default credential chain is used (environment variables, EC2/ECS instance roles, IRSA).',
                    )}
                </Alert>
            )}

            <details className="group">
                <summary className="btn gap-1 btn-ghost btn-sm">
                    <ChevronRightIcon className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
                    {__('Advanced S3 Settings')}
                </summary>
                <div className="mt-3 space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input
                            label={__('Custom Endpoint')}
                            placeholder="https://s3.custom-provider.com"
                            hint={__('For S3-compatible storage (MinIO, DigitalOcean Spaces, Backblaze B2, etc.).')}
                            {...textField(props, 'custom_endpoint')}
                        />
                        <Input
                            label={__('Public Endpoint')}
                            placeholder="https://s3-public.example.com"
                            hint={__('Used for presigned download URLs when the internal endpoint differs from the public URL.')}
                            {...textField(props, 'public_endpoint')}
                        />
                    </div>
                    <Checkbox
                        label={__('Use Path-Style Endpoint')}
                        hint={__('Required for most S3-compatible providers (MinIO, etc.).')}
                        {...checkboxField(props, 'use_path_style_endpoint')}
                    />
                    <Input
                        label={__('IAM Role ARN')}
                        placeholder="arn:aws:iam::123456789012:role/my-role"
                        hint={__('Assume this IAM role via STS before accessing S3.')}
                        {...textField(props, 'custom_role_arn')}
                    />
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input
                            label={__('Role Session Name')}
                            placeholder="databasement"
                            hint={__('Identifier for the assumed role session.')}
                            {...textField(props, 'role_session_name')}
                        />
                        <Input
                            label={__('STS Endpoint')}
                            placeholder="https://sts.amazonaws.com"
                            hint={__('Custom STS endpoint for role assumption.')}
                            {...textField(props, 'sts_endpoint')}
                        />
                    </div>
                </div>
            </details>
        </div>
    );
}
