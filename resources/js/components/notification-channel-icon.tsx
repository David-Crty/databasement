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

const ICONS: Record<string, IconComponent> = {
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
 * The icon of a notification channel type (`NotificationChannelType::icon()`).
 */
export function NotificationChannelIcon({ type, className }: { type: string; className?: string }) {
    const Icon = ICONS[type] ?? BellIcon;

    return <Icon className={className} aria-hidden="true" />;
}
