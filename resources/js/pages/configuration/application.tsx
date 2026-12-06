import { ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { Head, useForm } from '@inertiajs/react';

import { update } from '@/actions/App/Http/Controllers/Web/Configuration/ApplicationConfigurationController';
import { CardHeading } from '@/components/card-heading';
import { ConfigRow } from '@/components/configuration/config-row';
import { EnvironmentTable, type EnvironmentVariable } from '@/components/configuration/environment-table';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Toggle } from '@/components/ui/toggle';
import { configurationLayout } from '@/layouts/configuration-layout';
import { __ } from '@/lib/i18n';

export interface Props {
    environment: EnvironmentVariable[];
    settings: { adminerEnabled: boolean };
    can: { manage: boolean };
}

export default function ApplicationConfiguration({ environment, settings, can }: Props) {
    const form = useForm({ adminer_enabled: settings.adminerEnabled });

    return (
        <>
            <Head title={__('Configuration')} />

            <Card shadow className="min-w-0">
                <CardHeading
                    title={__('Application')}
                    subtitle={__('Environment variables controlling application behavior.')}
                    docs="self-hosting/configuration/application"
                />
                <EnvironmentTable rows={environment} />

                <form
                    className="mt-4 border-t border-base-200/60 pt-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.submit(update(), { preserveScroll: true });
                    }}
                >
                    <div className="divide-y divide-base-200/80">
                        <ConfigRow
                            label={__('Database Browser')}
                            htmlFor="adminer-enabled"
                            description={__(
                                'Enable the built-in Adminer database browser for viewing and managing database contents. Not available for servers connected through SSH tunnels or remote agents.',
                            )}
                        >
                            <Toggle
                                id="adminer-enabled"
                                checked={form.data.adminer_enabled}
                                disabled={!can.manage}
                                onChange={(checked) => form.setData('adminer_enabled', checked)}
                            />
                        </ConfigRow>

                        {form.data.adminer_enabled && (
                            <div className="space-y-3 py-4">
                                <Alert icon={InformationCircleIcon} className="alert-info">
                                    {__(
                                        'Access to the database browser is controlled by the "Use Adminer" ability on each role. Manage it under Roles.',
                                    )}
                                </Alert>
                                <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                                    {__(
                                        'Users will have the same permissions as the database connection user configured on each server. Ensure connection users have appropriate privilege levels.',
                                    )}
                                </Alert>
                            </div>
                        )}
                    </div>

                    {can.manage && (
                        <div className="flex items-center justify-end border-t border-base-200/60 pt-6">
                            <Button type="submit" label={__('Save Application Settings')} className="btn-primary" loading={form.processing} />
                        </div>
                    )}
                </form>
            </Card>
        </>
    );
}

ApplicationConfiguration.layout = configurationLayout<Props>(({ can }) =>
    can.manage ? __('Manage application settings.') : __('View application settings. Only administrators can modify these settings.'),
);
