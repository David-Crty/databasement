import { NotificationChannelTypeIcon, type NotificationChannelTypeValue } from '@/components/notification-channel-type-icon';

/**
 * A channel type's label with its icon.
 */
export function NotificationChannelTypeBadge({ type, label }: { type: NotificationChannelTypeValue; label: string }) {
    return (
        <span className="badge badge-outline badge-sm whitespace-nowrap">
            <NotificationChannelTypeIcon type={type} className="h-3 w-3" />
            {label}
        </span>
    );
}
