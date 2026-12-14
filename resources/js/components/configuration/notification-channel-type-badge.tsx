import { NotificationChannelTypeIcon, type NotificationChannelTypeValue } from '@/components/notification-channel-type-icon';
import { Badge } from '@/components/ui/badge';

/**
 * A channel type's label with its icon.
 */
export function NotificationChannelTypeBadge({ type, label }: { type: NotificationChannelTypeValue; label: string }) {
    return (
        <Badge className="badge-ghost whitespace-nowrap">
            <NotificationChannelTypeIcon type={type} className="h-3.5 w-3.5" />
            {label}
        </Badge>
    );
}
