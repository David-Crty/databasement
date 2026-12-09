import { useForm } from '@inertiajs/react';

import { store, update } from '@/actions/App/Http/Controllers/Web/Configuration/NotificationChannelController';
import { type NotificationChannelTypeValue } from '@/components/notification-channel-type-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, type SelectOption } from '@/components/ui/select';
import { __ } from '@/lib/i18n';
import { useClearErrorsOnChange } from '@/hooks/use-clear-errors-on-change';

export interface NotificationChannelRow {
    id: string;
    name: string;
    type: NotificationChannelTypeValue;
    typeLabel: string;
    summary: string;
    /** The stored config with the secrets blanked. */
    config: Record<string, string>;
    /** The secrets the channel stores: left blank, they keep their value. */
    storedSecrets: string[];
}

interface ConfigField {
    field: string;
    label: string;
    secret?: boolean;
    required?: boolean;
    hint?: string;
    placeholder?: string;
}

function configFields(type: string): ConfigField[] {
    switch (type) {
        case 'email':
            return [{ field: 'to', label: __('Recipient Emails'), hint: __('Separate multiple addresses with a comma.'), required: true }];
        case 'slack':
            return [{ field: 'webhook_url', label: __('Webhook URL'), secret: true }];
        case 'discord':
            return [
                { field: 'token', label: __('Bot Token'), secret: true },
                { field: 'channel_id', label: __('Channel ID'), required: true },
            ];
        case 'discord_webhook':
            return [{ field: 'url', label: __('Webhook URL'), secret: true }];
        case 'telegram':
            return [
                { field: 'bot_token', label: __('Bot Token'), secret: true },
                { field: 'chat_id', label: __('Chat ID'), required: true },
                {
                    field: 'topic_id',
                    label: __('Topic ID'),
                    hint: __('Optional. The message thread ID for sending to a specific topic in a forum group.'),
                },
            ];
        case 'pushover':
            return [
                { field: 'token', label: __('App Token'), secret: true },
                { field: 'user_key', label: __('User Key'), secret: true },
            ];
        case 'gotify':
            return [
                { field: 'url', label: __('Server URL'), placeholder: __('https://gotify.example.com'), required: true },
                { field: 'token', label: __('App Token'), secret: true },
            ];
        case 'pushplus':
            return [
                { field: 'token', label: __('Token'), secret: true },
                {
                    field: 'channel',
                    label: __('Channel (optional)'),
                    placeholder: 'wechat',
                    hint: __('PushPlus delivery channel, e.g. wechat, app or mail. Defaults to wechat.'),
                },
                { field: 'topic', label: __('Topic (optional)'), hint: __('Group code to push to the members of a PushPlus group.') },
            ];
        case 'webhook':
            return [
                { field: 'url', label: __('Webhook URL'), required: true },
                { field: 'secret', label: __('Secret (optional)'), secret: true },
            ];
        default:
            return [];
    }
}

interface NotificationChannelModalProps {
    /** The channel to edit, or null to add one. */
    channel: NotificationChannelRow | null;
    types: SelectOption[];
    onClose: () => void;
}

/**
 * Add or edit a channel, mounted while open. A channel keeps its type.
 */
export function NotificationChannelModal({ channel, types, onClose }: NotificationChannelModalProps) {
    const form = useForm<{ name: string; type: string; config: Record<string, string> }>({
        name: channel?.name ?? '',
        type: channel?.type ?? 'email',
        config: channel?.config ?? {},
    });
    useClearErrorsOnChange(form);
    const errors = form.errors as Partial<Record<string, string>>;

    const save = () => form.submit(channel ? update(channel.id) : store(), { preserveState: true, preserveScroll: true, onSuccess: onClose });

    return (
        <Modal
            open
            onClose={onClose}
            persistent={form.processing}
            title={channel ? __('Edit Channel') : __('Add Channel')}
            actions={
                <>
                    <Button label={__('Cancel')} disabled={form.processing} onClick={onClose} />
                    <Button label={__('Save')} className="btn-primary" loading={form.processing} onClick={save} />
                </>
            }
        >
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    save();
                }}
            >
                <Input
                    label={__('Name')}
                    placeholder={__('e.g., DBA Team Alerts')}
                    required
                    value={form.data.name}
                    error={errors.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                />

                {channel ? (
                    <Input label={__('Type')} value={channel.typeLabel} disabled />
                ) : (
                    <Select
                        label={__('Type')}
                        options={types}
                        value={form.data.type}
                        error={errors.type}
                        onChange={(event) => form.setData((data) => ({ ...data, type: event.target.value, config: {} }))}
                    />
                )}

                {configFields(form.data.type).map(({ field, label, secret, required, hint, placeholder }) => {
                    const Control = secret ? PasswordInput : Input;

                    return (
                        <Control
                            key={field}
                            label={label}
                            hint={hint}
                            required={required}
                            placeholder={secret && channel?.storedSecrets.includes(field) ? '********' : placeholder}
                            value={form.data.config[field] ?? ''}
                            error={errors[`config.${field}`]}
                            onChange={(event) => form.setData('config', { ...form.data.config, [field]: event.target.value })}
                        />
                    );
                })}

                {channel && <p className="text-xs text-base-content/50">{__('Leave password fields blank to keep existing values.')}</p>}

                <button type="submit" hidden disabled={form.processing} />
            </form>
        </Modal>
    );
}
