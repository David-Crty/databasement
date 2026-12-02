import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

import { CopyInput } from '@/components/copy-input';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { SvgIcon } from '@/components/ui/svg-icon';
import { Tabs } from '@/components/ui/tabs';
import { useFlashedValue } from '@/hooks/use-flashed-value';
import { __ } from '@/lib/i18n';

import dockerSvg from '../../../svg/devicons/docker.svg?raw';
import kubernetesSvg from '../../../svg/devicons/kubernetes.svg?raw';

type InstallTab = 'docker-compose' | 'helm' | 'docker';

/**
 * A new agent token with its install snippets, shown once from the flash the
 * server sends after creating an agent or regenerating its token.
 */
export function AgentTokenModal() {
    const [install, dismiss] = useFlashedValue('agentToken');
    const [tab, setTab] = useState<InstallTab>('docker-compose');

    return (
        <Modal
            open={install !== null}
            onClose={dismiss}
            title={__('Agent Token')}
            persistent
            className="backdrop-blur"
            boxClassName="max-w-2xl"
            actions={<Button label={__('Done')} className="btn-primary" onClick={dismiss} />}
        >
            {install && (
                <>
                    <Alert icon={ExclamationTriangleIcon} className="mb-5 alert-warning">
                        <span className="block font-semibold">{__('Save this token — it will not be shown again.')}</span>
                        <span className="mt-0.5 block text-sm opacity-80">{__('Store it somewhere safe before closing this dialog.')}</span>
                    </Alert>

                    <CopyInput value={install.envVars} label={__('Set these in your agent environment')} multiline rows={2} />

                    <p className="mt-6 mb-1 text-sm font-semibold">{__('Deploy the agent next to your database')}</p>

                    <Tabs<InstallTab>
                        value={tab}
                        onChange={setTab}
                        labelClassName="tabs-sm"
                        tabs={[
                            {
                                value: 'docker-compose',
                                label: __('Docker Compose'),
                                icon: <SvgIcon svg={dockerSvg} />,
                                content: (
                                    <CopyInput
                                        value={install.dockerCompose}
                                        label={__('Add this service to your docker-compose.yml, then run docker compose up -d')}
                                        multiline
                                        rows={8}
                                    />
                                ),
                            },
                            {
                                value: 'helm',
                                label: __('Helm / Kubernetes'),
                                icon: <SvgIcon svg={kubernetesSvg} />,
                                content: <CopyInput value={install.helm} label={__('Install the chart with only this agent')} multiline rows={8} />,
                            },
                            {
                                value: 'docker',
                                label: __('Docker'),
                                icon: <SvgIcon svg={dockerSvg} />,
                                content: <CopyInput value={install.docker} label={__('Run the agent as a Docker container')} multiline rows={5} />,
                            },
                        ]}
                    />

                    <p className="mt-2 text-sm">
                        <a
                            href="https://david-crty.github.io/databasement/user-guide/agents"
                            target="_blank"
                            rel="noopener"
                            className="link link-primary"
                        >
                            {__('Read the agent documentation')}
                        </a>
                    </p>
                </>
            )}
        </Modal>
    );
}
