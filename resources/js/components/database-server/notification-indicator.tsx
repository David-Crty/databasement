import { BellIcon, BellSlashIcon } from '@heroicons/react/24/outline';

import { Popover } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/** `NotificationTrigger` values. */
export type NotificationTriggerValue = 'all' | 'success' | 'failure' | 'none';

export interface ServerNotifications {
    trigger: NotificationTriggerValue;
    label: string;
    selection: 'all' | 'selected';
    /** The first selected channels, when the server picks its channels. */
    channels: { name: string; typeLabel: string }[];
    selectedCount: number;
}

const TRIGGER_CLASS: Record<NotificationTriggerValue, string> = {
    none: 'text-base-content/30',
    failure: 'text-warning',
    success: 'text-info',
    all: 'text-success',
};

/**
 * The bell of a row of the servers list: what the server notifies on, and
 * through which channels.
 */
export function NotificationIndicator({ notifications, totalChannels }: { notifications: ServerNotifications; totalChannels: number }) {
    const { trigger, selection, channels, selectedCount } = notifications;
    const Icon = trigger === 'none' ? BellSlashIcon : BellIcon;
    const count = selection === 'selected' ? selectedCount : totalChannels;

    return (
        <Popover
            trigger={<Icon className={cn('h-4 w-4', TRIGGER_CLASS[trigger])} aria-hidden="true" />}
            label={notifications.label}
            className="space-y-1"
        >
            <div className="font-semibold">{notifications.label}</div>
            {trigger !== 'none' && (
                <>
                    <div className="text-base-content/70">
                        {selection === 'all' ? __('All channels') : __('Selected channels')} ({count})
                    </div>
                    {count === 0 ? (
                        <div className="text-xs text-warning">{__('No channels configured.')}</div>
                    ) : (
                        selection === 'selected' && (
                            <ul className="list-inside list-disc text-xs text-base-content/60">
                                {channels.map((channel, index) => (
                                    <li key={index}>
                                        {channel.name} ({channel.typeLabel})
                                    </li>
                                ))}
                                {selectedCount > 5 && <li className="list-none">{__('... and :count more', { count: selectedCount - 5 })}</li>}
                            </ul>
                        )
                    )}
                </>
            )}
        </Popover>
    );
}
