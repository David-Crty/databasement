import { ArrowLeftIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { Head } from '@inertiajs/react';

import { update } from '@/actions/App/Http/Controllers/Web/Volume/VolumeController';
import { VolumeForm, type EditedVolume, type VolumeTypeOption } from '@/components/volume/volume-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/volumes';

export interface Props {
    volume: EditedVolume;
    types: VolumeTypeOption[];
}

export default function VolumeEdit({ volume, types }: Props) {
    return (
        <>
            <Head title={__('Edit Volume')} />
            <Header
                title={__('Edit Volume')}
                subtitle={__('Update storage volume configuration')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={index.url()} icon={ArrowLeftIcon} className="btn-ghost" />}
            />

            {volume.locked && (
                <Alert icon={LockClosedIcon} className="mb-6 alert-warning">
                    {__(
                        'This volume has existing snapshots, so its storage location is locked. You can still change the name, the storage limit and the credentials. New credentials are saved only if they pass a connection test.',
                    )}
                </Alert>
            )}

            <Card className="space-y-6">
                <VolumeForm types={types} volume={volume} action={update(volume.id)} submitLabel={__('Update Volume')} />
            </Card>
        </>
    );
}

VolumeEdit.layout = AppLayout;
