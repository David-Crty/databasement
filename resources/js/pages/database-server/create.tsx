import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Head } from '@inertiajs/react';

import { store } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerController';
import { ServerForm } from '@/components/database-server/server-form';
import type { ServerFormOptions } from '@/components/database-server/types';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/database-servers';

export type Props = ServerFormOptions;

export default function DatabaseServerCreate(props: Props) {
    return (
        <>
            <Head title={__('Create Database Server')} />
            <Header
                title={__('Create Database Server')}
                subtitle={__('Add a new database server to manage backups')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={index.url()} external icon={ArrowLeftIcon} className="btn-ghost" />}
            />
            <ServerForm options={props} action={store()} submitLabel={__('Create Database Server')} />
        </>
    );
}

DatabaseServerCreate.layout = AppLayout;
