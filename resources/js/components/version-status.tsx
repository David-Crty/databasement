import { ArrowPathIcon, ArrowRightIcon, CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';
import { useState } from 'react';

import dockerSvg from '../../svg/devicons/docker.svg?raw';
import kubernetesSvg from '../../svg/devicons/kubernetes.svg?raw';
import { CopyButton } from '@/components/copy-button';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { SvgIcon } from '@/components/ui/svg-icon';
import { __ } from '@/lib/i18n';
import { changelog } from '@/routes';
import type { VersionStatus as VersionStatusProps } from '@/types';

interface Instruction {
    name: string;
    icon: string;
    hint: string;
    command: string;
}

const instructions = (): Instruction[] => [
    {
        name: __('Docker Compose'),
        icon: dockerSvg,
        hint: __('Run from the folder where your docker-compose.yml is located'),
        command: 'docker compose pull\ndocker compose up -d',
    },
    {
        name: __('Helm / Kubernetes'),
        icon: kubernetesSvg,
        hint: __('Update the Helm repository and upgrade the release'),
        command: 'helm repo update\nhelm upgrade databasement databasement/databasement',
    },
    {
        name: __('Docker'),
        icon: dockerSvg,
        hint: __('Run from the folder where your .env file is located'),
        command:
            'docker pull davidcrty/databasement:1\ndocker stop databasement && docker rm databasement\ndocker run -d \\\n  --name databasement \\\n  -p 2226:2226 \\\n  --env-file .env \\\n  -v ./databasement-data:/data \\\n  davidcrty/databasement:1',
    },
];

/**
 * The footer's version indicator and its "How to update?" modal.
 */
export function VersionStatus({ status, repositoryUrl }: { status: VersionStatusProps; repositoryUrl: string }) {
    const [open, setOpen] = useState(false);
    const { current, commitHash, latest, upToDate } = status;

    return (
        <div className="inline-flex">
            {latest && current && !upToDate ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-warning/20 bg-warning/10 px-2 py-0.5 text-sm font-medium text-warning transition-all hover:border-warning/35 hover:bg-warning/20"
                    title={`${latest} ${__('available')}`}
                >
                    <span className="relative flex h-1.5 w-1.5 shrink-0">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-warning opacity-60" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-warning" />
                    </span>
                    {latest} {__('available')}
                </button>
            ) : current || commitHash ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-base-content/60 transition-colors hover:text-base-content"
                >
                    {upToDate && (
                        <span className="flex h-1.5 w-1.5 shrink-0">
                            <span className="block h-full w-full rounded-full bg-success opacity-70" />
                        </span>
                    )}
                    <span className="font-mono">{current ?? commitHash}</span>
                </button>
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex link items-center gap-1.5 text-sm text-base-content/60 link-hover"
                >
                    {__('How to update?')}
                </button>
            )}

            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title={__('How to update?')}
                className="backdrop-blur"
                boxClassName="max-w-2xl"
                actions={<Button label={__('Done')} className="btn-primary" onClick={() => setOpen(false)} />}
            >
                <StatusAlert status={status} />

                {commitHash && (
                    <Alert className="mb-4 alert-info">
                        {__('Current commit hash:')}{' '}
                        <span className="font-mono font-semibold">
                            <a href={`${repositoryUrl}/commit/${commitHash}`} target="_blank" rel="noopener" className="link">
                                {commitHash}
                            </a>
                        </span>
                    </Alert>
                )}

                <p className="mb-4 text-sm">
                    <Link href={changelog.url()} className="link link-primary">
                        {__('See what changed in each release')}
                    </Link>
                </p>

                <div className="tabs tabs-border tabs-sm">
                    {instructions().map((instruction, index) => (
                        <InstructionTab key={instruction.name} instruction={instruction} checked={index === 0} />
                    ))}
                </div>
            </Modal>
        </div>
    );
}

function InstructionTab({ instruction, checked }: { instruction: Instruction; checked: boolean }) {
    return (
        <>
            <label className="tab gap-2">
                <input type="radio" name="update-instructions" defaultChecked={checked} />
                <SvgIcon svg={instruction.icon} />
                {instruction.name}
            </label>
            <div className="tab-content px-3 py-5">
                <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-sm opacity-70">{instruction.hint}</p>
                    <CopyButton text={instruction.command} />
                </div>
                <pre className="overflow-x-auto rounded-box bg-neutral p-5 text-sm text-neutral-content">
                    <code className="break-all whitespace-pre-wrap select-all">{instruction.command}</code>
                </pre>
            </div>
        </>
    );
}

function StatusAlert({ status: { current, latest, releaseUrl, upToDate } }: { status: VersionStatusProps }) {
    const latestLink = (className: string) => (
        <a href={releaseUrl ?? undefined} target="_blank" rel="noopener" className={className}>
            {latest}
        </a>
    );

    if (latest && current && upToDate) {
        return (
            <Alert icon={CheckCircleIcon} className="mb-4 alert-success">
                {__('You are running the latest version')} {latestLink('link font-mono font-semibold')}
            </Alert>
        );
    }

    if (latest && current) {
        return (
            <Alert icon={ArrowPathIcon} className="mb-4 alert-warning">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                    {__('Update available:')}
                    <span className="font-mono">{current}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {latestLink('link font-mono font-bold')}
                </span>
            </Alert>
        );
    }

    if (latest) {
        return (
            <>
                <Alert icon={ExclamationTriangleIcon} className="mb-4 alert-warning">
                    {__('Could not determine current version.')} {__('Latest available:')} {latestLink('link font-mono font-semibold')}
                </Alert>
                <Alert icon={InformationCircleIcon} className="mb-4 alert-info">
                    {__('You are not using a version tag. Consider using docker tag "1" instead of "latest" for reliable update detection.')}
                </Alert>
            </>
        );
    }

    if (current) {
        return (
            <Alert icon={ExclamationTriangleIcon} className="mb-4 alert-warning">
                {__('Could not determine latest version, check yourself on GitHub.')} {__('Current version:')}{' '}
                <span className="font-mono font-semibold">{current}</span>
            </Alert>
        );
    }

    return (
        <Alert icon={ExclamationTriangleIcon} className="mb-4 alert-warning">
            {__('Could not determine version information.')}
        </Alert>
    );
}
