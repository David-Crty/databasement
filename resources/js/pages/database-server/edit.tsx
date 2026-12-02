import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Head } from '@inertiajs/react';

import { update } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerController';
import { ServerForm } from '@/components/database-server/server-form';
import type { EditedServer, ServerFormOptions } from '@/components/database-server/types';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';

export interface Props extends ServerFormOptions {
    server: EditedServer;
    /** The page the user came from, where saving leads back. */
    returnUrl: string;
}

export default function DatabaseServerEdit({ server, returnUrl, ...options }: Props) {
    return (
        <>
            <Head title={__('Edit Database Server')} />
            <Header
                title={__('Edit Database Server')}
                subtitle={__('Update your database server configuration')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={returnUrl} external icon={ArrowLeftIcon} className="btn-ghost" />}
            />
            <ServerForm
                options={options}
                server={server}
                returnUrl={returnUrl}
                action={update(server.id)}
                submitLabel={__('Update Database Server')}
            />
        </>
    );
}

DatabaseServerEdit.layout = AppLayout;
