import { Head } from '@inertiajs/react';

import { CardHeading } from '@/components/card-heading';
import { EnvironmentTable, type EnvironmentVariable } from '@/components/configuration/environment-table';
import { Card } from '@/components/ui/card';
import { configurationLayout } from '@/layouts/configuration-layout';
import { __ } from '@/lib/i18n';

export interface Props {
    environment: EnvironmentVariable[];
}

export default function AuthenticationConfiguration({ environment }: Props) {
    return (
        <>
            <Head title={__('Configuration')} />

            <Card shadow className="min-w-0">
                <CardHeading
                    title={__('SSO')}
                    subtitle={__('OAuth and Single Sign-On authentication settings.')}
                    docs="self-hosting/configuration/sso"
                />
                <EnvironmentTable rows={environment} />
            </Card>
        </>
    );
}

AuthenticationConfiguration.layout = configurationLayout<Props>(() => __('OAuth and Single Sign-On authentication settings (read-only).'));
