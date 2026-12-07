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

/** `NotificationChannelType` values. */
export type NotificationChannelTypeValue =
    'email' | 'slack' | 'discord' | 'discord_webhook' | 'telegram' | 'pushover' | 'gotify' | 'pushplus' | 'webhook';

/** `NotificationChannelType::icon()`. */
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
 * The icon of a notification channel type.
 */
export function NotificationChannelTypeIcon({ type, className }: { type: NotificationChannelTypeValue; className?: string }) {
    const Icon = ICONS[type];

    return <Icon className={className} aria-hidden="true" />;
}
