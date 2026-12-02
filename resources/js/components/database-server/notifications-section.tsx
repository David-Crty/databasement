import {
    AdjustmentsHorizontalIcon,
    BellAlertIcon,
    BellSlashIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    PlusIcon,
    UserGroupIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline';
import { CheckIcon } from '@heroicons/react/24/solid';

import { NotificationChannelTypeIcon } from '@/components/notification-channel-type-icon';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { __, trans_choice } from '@/lib/i18n';
import { notification as notificationConfiguration } from '@/routes/configuration';

import { FormSection } from './form-section';
import type { ChannelSelection, NotificationChannelOption, NotificationTrigger, SectionProps } from './types';

interface NotificationsSectionProps extends SectionProps {
    step: number;
    channels: NotificationChannelOption[];
}

function Heading({ title, hint, invalid = false }: { title: string; hint: string; invalid?: boolean }) {
    return (
        <div>
            <p className={cn('text-sm font-semibold', invalid && 'text-error')}>{title}</p>
            <p className={cn('text-xs', invalid ? 'text-error/80' : 'text-base-content/60')}>{hint}</p>
        </div>
    );
}

/**
 * When the server notifies, and through which channels.
 */
export function NotificationsSection({ data, errors, update, step, channels }: NotificationsSectionProps) {
    const triggers = [
        { value: 'all', icon: BellAlertIcon, label: __('All events'), hint: __('Success & failure'), color: 'info' },
        { value: 'success', icon: CheckCircleIcon, label: __('Success only'), hint: __('Completed backups'), color: 'success' },
        { value: 'failure', icon: ExclamationTriangleIcon, label: __('Failure only'), hint: __('Errors & timeouts'), color: 'error' },
        { value: 'none', icon: BellSlashIcon, label: __('Disabled'), hint: __('No notifications'), color: 'default' },
    ] as const;
    const triggerLabels: Partial<Record<NotificationTrigger, string>> = {
        all: __('all events'),
        success: __('success events only'),
        failure: __('failure events only'),
    };

    const disabled = data.notification_trigger === 'none';
    const selected = data.notification_channel_ids;
    const channelError = errors.notification_channel_ids;
    const channelCount = data.notification_channel_selection === 'all' ? channels.length : selected.length;

    const toggleChannel = (id: string) =>
        update({ notification_channel_ids: selected.includes(id) ? selected.filter((current) => current !== id) : [...selected, id] });

    return (
        <FormSection step={step} title={__('Notifications')}>
            <div className="space-y-5">
                <div className="space-y-2">
                    <Heading title={__('Notify me on')} hint={__('When should this server send a notification?')} />
                    <RadioCardGroup label={__('Notification trigger')} className="grid-cols-2 sm:grid-cols-4">
                        {triggers.map((trigger) => (
                            <RadioCard
                                key={trigger.value}
                                name="notification_trigger"
                                value={trigger.value}
                                icon={trigger.icon}
                                label={trigger.label}
                                hint={trigger.hint}
                                color={trigger.color}
                                checked={data.notification_trigger === trigger.value}
                                onChange={(value) => update({ notification_trigger: value as NotificationTrigger })}
                            />
                        ))}
                    </RadioCardGroup>
                </div>

                {!disabled && channels.length === 0 && (
                    <div className="flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-base-300 bg-base-200/50 px-6 py-10 text-center">
                        <span className="inline-flex items-center justify-center rounded-full bg-base-200 p-3">
                            <BellAlertIcon className="h-6 w-6 text-base-content/50" aria-hidden="true" />
                        </span>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold">{__('No notification channels yet')}</p>
                            <p className="max-w-xs text-xs text-base-content/60">
                                {__('Add at least one channel (Email, Slack, Webhook…) to receive backup alerts.')}
                            </p>
                        </div>
                        <Button
                            icon={PlusIcon}
                            className="btn-primary btn-sm"
                            href={notificationConfiguration.url()}
                            newTab
                            label={__('Create your first channel')}
                        />
                    </div>
                )}

                {!disabled && channels.length > 0 && (
                    <div className="space-y-2">
                        <Heading title={__('Send to')} hint={__('Target one or all of your notification channels.')} />
                        <RadioCardGroup label={__('Send to')} className="grid-cols-1 sm:grid-cols-2">
                            <RadioCard
                                name="notification_channel_selection"
                                value="all"
                                icon={UserGroupIcon}
                                label={__('All channels')}
                                hint={__(':count configured', { count: channels.length })}
                                horizontal
                                checked={data.notification_channel_selection === 'all'}
                                onChange={(value) => update({ notification_channel_selection: value as ChannelSelection })}
                            />
                            <RadioCard
                                name="notification_channel_selection"
                                value="selected"
                                icon={AdjustmentsHorizontalIcon}
                                label={__('Specific channels')}
                                hint={__('Pick individual channels')}
                                horizontal
                                checked={data.notification_channel_selection === 'selected'}
                                onChange={(value) => update({ notification_channel_selection: value as ChannelSelection })}
                            />
                        </RadioCardGroup>
                    </div>
                )}

                {!disabled && channels.length > 0 && data.notification_channel_selection === 'selected' && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <Heading
                                title={__('Select channels')}
                                hint={__(':selected of :total selected', { selected: selected.length, total: channels.length })}
                                invalid={channelError !== undefined}
                            />
                            {selected.length > 0 && (
                                <button
                                    type="button"
                                    className="cursor-pointer text-xs text-base-content/60 hover:text-base-content hover:underline"
                                    onClick={() => update({ notification_channel_ids: [] })}
                                >
                                    {__('Clear all')}
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {channels.map((channel) => {
                                const isSelected = selected.includes(channel.value);

                                return (
                                    <button
                                        key={channel.value}
                                        type="button"
                                        role="checkbox"
                                        aria-checked={isSelected}
                                        className={cn(
                                            'relative flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 text-left transition-all',
                                            isSelected ? 'border-primary bg-primary/5 shadow-sm' : 'border-base-300 bg-base-100 hover:bg-base-200',
                                        )}
                                        onClick={() => toggleChannel(channel.value)}
                                    >
                                        <span
                                            className={cn(
                                                'shrink-0 rounded-md p-2',
                                                isSelected ? 'bg-primary/10 text-primary' : 'bg-base-200 text-base-content/60',
                                            )}
                                        >
                                            <NotificationChannelTypeIcon type={channel.type} className="h-5 w-5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-semibold">{channel.label}</span>
                                            <span className="block truncate text-xs text-base-content/60">{channel.typeLabel}</span>
                                        </span>
                                        <span
                                            className={cn(
                                                'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2',
                                                isSelected ? 'border-primary bg-primary' : 'border-base-300',
                                            )}
                                        >
                                            {isSelected && <CheckIcon className="h-3.5 w-3.5 text-primary-content" aria-hidden="true" />}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        {channelError !== undefined && (
                            <Alert icon={XCircleIcon} className="alert-error">
                                {__('Select at least one channel, or switch to “All channels”.')}
                            </Alert>
                        )}
                    </div>
                )}

                {disabled ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-base-300 bg-base-200 px-4 py-3">
                        <BellSlashIcon className="mt-0.5 h-5 w-5 shrink-0 text-base-content/50" aria-hidden="true" />
                        <p className="text-sm leading-snug text-base-content/70">
                            {__('Notifications are disabled for this server. No alerts will be sent.')}
                        </p>
                    </div>
                ) : channels.length > 0 && channelCount > 0 ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/5 px-4 py-3">
                        <BellAlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                        <p className="text-sm leading-snug">
                            {__('Notifications will be sent to')}{' '}
                            <span className="font-semibold">{trans_choice('{1} :count channel|[2,*] :count channels', channelCount)}</span> {__('on')}{' '}
                            <span className="font-semibold">{triggerLabels[data.notification_trigger] ?? ''}</span>.
                        </p>
                    </div>
                ) : channels.length > 0 ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3">
                        <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
                        <p className="text-sm leading-snug">
                            <span className="font-semibold">{__('No channels selected.')}</span>{' '}
                            {__('Pick at least one channel above, or switch to “All channels”.')}
                        </p>
                    </div>
                ) : null}
            </div>
        </FormSection>
    );
}
