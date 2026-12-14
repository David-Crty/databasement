import { ArrowLeftIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import { store as regenerateToken } from '@/actions/App/Http/Controllers/Web/Agent/AgentTokenController';
import { update } from '@/actions/App/Http/Controllers/Web/Agent/AgentController';
import { AgentForm } from '@/components/agent/agent-form';
import { AgentTokenModal } from '@/components/agent/agent-token-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Header } from '@/components/ui/header';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { index } from '@/routes/agents';

export interface Props {
    agent: { id: string; name: string };
}

export default function AgentEdit({ agent }: Props) {
    const [confirming, setConfirming] = useState(false);
    const [processing, setProcessing] = useState(false);

    const regenerate = () =>
        router.visit(regenerateToken(agent.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setConfirming(false);
            },
        });

    return (
        <>
            <Head title={__('Edit Agent')} />
            <Header
                title={__('Edit Agent')}
                subtitle={__('Update agent configuration')}
                separator
                className="mb-6"
                actions={<Button label={__('Back')} href={index.url()} icon={ArrowLeftIcon} className="btn-ghost" />}
            />

            <Card className="space-y-6">
                <AgentForm action={update(agent.id)} submitLabel={__('Update Agent')} name={agent.name} />
            </Card>

            <Card className="mt-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-semibold">{__('API Token')}</h3>
                        <p className="text-sm text-base-content/70">{__('Regenerate the agent token if compromised.')}</p>
                    </div>
                    <Button label={__('Regenerate Token')} icon={ArrowPathIcon} className="btn-sm btn-warning" onClick={() => setConfirming(true)} />
                </div>
            </Card>

            <ConfirmModal
                open={confirming}
                title={__('Regenerate Token')}
                message={__('This will revoke the current token. The agent will need to be reconfigured with the new token.')}
                confirmLabel={__('Regenerate')}
                confirmClassName="btn-warning"
                processing={processing}
                onConfirm={regenerate}
                onClose={() => setConfirming(false)}
            />

            <AgentTokenModal />
        </>
    );
}

AgentEdit.layout = AppLayout;
