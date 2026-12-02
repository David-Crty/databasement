import {
    BellAlertIcon,
    BellIcon,
    ChatBubbleLeftRightIcon,
    ChatBubbleOvalLeftIcon,
    DevicePhoneMobileIcon,
    EnvelopeIcon,
    GlobeAltIcon,
    PaperAirplaneIcon,
} from '@heroicons/react/24/outline';

import type { IconComponent } from '@/components/ui/icon';

import type { NotificationChannelTypeValue } from './notification-channel-modal';

const ICONS: Record<NotificationChannelTypeValue, IconComponent> = {
    email: EnvelopeIcon,
    slack: ChatBubbleLeftRightIcon,
    discord: ChatBubbleOvalLeftIcon,
    discord_webhook: ChatBubbleOvalLeftIcon,
    telegram: PaperAirplaneIcon,
    pushover: DevicePhoneMobileIcon,
    gotify: BellIcon,
    pushplus: BellAlertIcon,
    webhook: GlobeAltIcon,
};

/**
 * A channel type's label with its icon (`NotificationChannelType::icon()`).
 */
export function NotificationChannelTypeBadge({ type, label }: { type: NotificationChannelTypeValue; label: string }) {
    const Icon = ICONS[type];

    return (
        <span className="badge badge-outline badge-sm whitespace-nowrap">
            <Icon className="h-3 w-3" aria-hidden="true" />
            {label}
        </span>
    );
}
