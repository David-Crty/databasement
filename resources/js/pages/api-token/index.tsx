import { ExclamationTriangleIcon, InformationCircleIcon, PlusIcon, TrashIcon, UserIcon } from '@heroicons/react/24/outline';
import { Head, router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { destroy, store } from '@/actions/App/Http/Controllers/Web/ApiToken/ApiTokenController';
import { AbilityBadges, type AbilityBadge } from '@/components/ability-badges';
import { AbilityToggles, type AbilityGroup } from '@/components/ability-toggles';
import { CopyInput } from '@/components/copy-input';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Header } from '@/components/ui/header';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Toggle } from '@/components/ui/toggle';
import { Tooltip } from '@/components/ui/tooltip';
import { useFlashedValue } from '@/hooks/use-flashed-value';
import AppLayout from '@/layouts/app-layout';
import { __ } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface ApiTokenRow {
    id: number;
    name: string;
    followsUser: boolean;
    abilities: AbilityBadge[];
    owner: { name: string; role: string | null } | null;
    createdAt: string | null;
    lastUsedAt: string | null;
    can: { delete: boolean };
}

export interface Props {
    tokens: ApiTokenRow[];
    /** The abilities a scoped token may carry: those its user holds. */
    abilityGroups: AbilityGroup[];
}

export default function ApiTokenIndex({ tokens, abilityGroups }: Props) {
    const [creating, setCreating] = useState(false);
    const [revoking, setRevoking] = useState<ApiTokenRow | null>(null);
    const [processing, setProcessing] = useState(false);
    const [newToken, dismissToken] = useFlashedValue('apiToken');

    const revoke = () => {
        if (!revoking) {
            return;
        }

        router.visit(destroy(revoking.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setRevoking(null);
            },
        });
    };

    return (
        <>
            <Head title={__('API Tokens')} />

            <Header
                title={__('API Tokens')}
                subtitle={__('Manage your personal access tokens for API authentication')}
                separator
                className="mb-6"
                actions={<Button label={__('Create Token')} icon={PlusIcon} className="btn-primary" onClick={() => setCreating(true)} />}
            />

            <Alert icon={InformationCircleIcon} className="mb-4 alert-info">
                {__('API tokens authenticate requests to both the')}{' '}
                <a
                    href="https://david-crty.github.io/databasement/user-guide/api"
                    className="link font-medium link-primary"
                    target="_blank"
                    rel="noopener"
                >
                    {__('REST API')}
                </a>{' '}
                {__('and the')}{' '}
                <a
                    href="https://david-crty.github.io/databasement/user-guide/mcp"
                    className="link font-medium link-primary"
                    target="_blank"
                    rel="noopener"
                >
                    {__('MCP server')}
                </a>
                .
            </Alert>

            <Card>
                {tokens.length === 0 ? (
                    <EmptyState title={__('No API tokens yet. Create one to get started.')} />
                ) : (
                    <ul className="divide-y divide-base-200">
                        {tokens.map((token) => (
                            <TokenItem key={token.id} token={token} onRevoke={() => setRevoking(token)} />
                        ))}
                    </ul>
                )}
            </Card>

            <CreateTokenModal open={creating} abilityGroups={abilityGroups} onClose={() => setCreating(false)} />

            <Modal
                open={newToken !== null}
                onClose={dismissToken}
                title={__('API Token Created')}
                separator
                persistent
                actions={<Button label={__('Done')} className="btn-primary" onClick={dismissToken} />}
            >
                <Alert icon={ExclamationTriangleIcon} className="mb-4 alert-warning">
                    {__("Make sure to copy your token now. You won't be able to see it again!")}
                </Alert>
                <CopyInput value={newToken ?? ''} label={__('API Token')} />
            </Modal>

            <ConfirmModal
                open={revoking !== null}
                title={__('Revoke API Token')}
                message={__(
                    'Are you sure you want to revoke this token? Any applications using this token will no longer be able to access the API.',
                )}
                confirmLabel={__('Revoke Token')}
                processing={processing}
                onConfirm={revoke}
                onClose={() => setRevoking(null)}
            />
        </>
    );
}

ApiTokenIndex.layout = AppLayout;

function TokenItem({ token, onRevoke }: { token: ApiTokenRow; onRevoke: () => void }) {
    return (
        <li className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">
                <div className="font-semibold">{token.name}</div>

                <div className="mt-2">
                    {token.followsUser ? (
                        <div className="flex flex-wrap items-center gap-1">
                            <Tooltip
                                tip={`${__('Can do whatever its user can, and changes with their role.')} ${__('The abilities shown are the ones its user has in this organization.')}`}
                                placement="right"
                            >
                                <Badge
                                    value={__('Follow user permissions')}
                                    icon={UserIcon}
                                    tabIndex={0}
                                    className="badge-outline whitespace-nowrap"
                                />
                            </Tooltip>
                            <AbilityBadges abilities={token.abilities} />
                        </div>
                    ) : (
                        <AbilityBadges abilities={token.abilities} />
                    )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/60">
                    {token.owner && (
                        <span>
                            {token.owner.name}
                            {token.owner.role && <Badge value={token.owner.role} className="ml-1 badge-neutral" />}
                        </span>
                    )}
                    <span>
                        {__('Created')} {token.createdAt}
                    </span>
                    <span>{token.lastUsedAt ? `${__('Last used')} ${token.lastUsedAt}` : __('Never used')}</span>
                </div>
            </div>

            {token.can.delete && (
                <Button icon={TrashIcon} tooltip={__('Revoke')} className="btn-square btn-ghost text-error btn-sm" onClick={onRevoke} />
            )}
        </li>
    );
}

function CreateTokenModal({ open, abilityGroups, onClose }: { open: boolean; abilityGroups: AbilityGroup[]; onClose: () => void }) {
    const form = useForm<{ name: string; full_access: boolean; abilities: string[] }>({ name: '', full_access: true, abilities: [] });
    useClearErrorsOnChange(form);

    const close = () => {
        form.reset();
        form.clearErrors();
        onClose();
    };

    const dismiss = () => {
        if (!form.processing) {
            close();
        }
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.submit(store(), { preserveScroll: true, onSuccess: close });
    };

    return (
        <Modal
            open={open}
            onClose={dismiss}
            title={__('Create API Token')}
            separator
            actions={
                <>
                    <Button label={__('Cancel')} onClick={dismiss} disabled={form.processing} />
                    <Button label={__('Create')} type="submit" form="create-api-token" className="btn-primary" loading={form.processing} />
                </>
            }
        >
            <form id="create-api-token" onSubmit={submit} noValidate>
                <Input
                    label={__('Token Name')}
                    placeholder={__('e.g., CI/CD Pipeline, Backup Script')}
                    hint={__('A descriptive name to identify this token')}
                    value={form.data.name}
                    error={form.errors.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                />

                <Toggle
                    label={__('Follow user permissions')}
                    className="toggle-primary"
                    checked={form.data.full_access}
                    onChange={(checked) => form.setData('full_access', checked)}
                />

                {!form.data.full_access && (
                    <div className="mt-4">
                        <div className="mb-2 text-sm text-base-content/70">{__('Select the abilities this token is allowed to use.')}</div>
                        <AbilityToggles
                            groups={abilityGroups}
                            selected={form.data.abilities}
                            onChange={(abilities) => form.setData('abilities', abilities)}
                        />
                        {Object.entries(form.errors)
                            .filter(([key]) => key.startsWith('abilities'))
                            .map(([key, message]) => (
                                <div key={key} className="mt-2 text-sm text-error">
                                    {message}
                                </div>
                            ))}
                    </div>
                )}
            </form>
        </Modal>
    );
}
