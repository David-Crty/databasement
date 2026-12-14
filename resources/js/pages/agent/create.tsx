import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Head } from '@inertiajs/react';

import { store } from '@/actions/App/Http/Controllers/Web/Agent/AgentController';
import { AgentForm } from '@/components/agent/agent-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/agents';

export type Props = Record<string, never>;

export default function AgentCreate() {
    return (
        <>
            <Head title={__('Create Agent')} />
            <Header
                title={__('Create Agent')}
                subtitle={__('Add a new remote agent for database backups')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={index.url()} icon={ArrowLeftIcon} className="btn-ghost" />}
            />
            <Card className="space-y-6">
                <AgentForm action={store()} submitLabel={__('Create Agent')} />
            </Card>
        </>
    );
}

AgentCreate.layout = AppLayout;
