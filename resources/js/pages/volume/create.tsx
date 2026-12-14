import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Head } from '@inertiajs/react';

import { store } from '@/actions/App/Http/Controllers/Web/Volume/VolumeController';
import { VolumeForm, type VolumeTypeOption } from '@/components/volume/volume-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/volumes';

export interface Props {
    types: VolumeTypeOption[];
}

export default function VolumeCreate({ types }: Props) {
    return (
        <>
            <Head title={__('Create Volume')} />
            <Header
                title={__('Create Volume')}
                subtitle={__('Add a new storage volume for backups')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={index.url()} icon={ArrowLeftIcon} className="btn-ghost" />}
            />
            <Card className="space-y-6">
                <VolumeForm types={types} action={store()} submitLabel={__('Create Volume')} />
            </Card>
        </>
    );
}

VolumeCreate.layout = AppLayout;
