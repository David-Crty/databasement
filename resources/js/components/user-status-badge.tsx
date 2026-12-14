import { Badge } from '@/components/ui/badge';
import { __ } from '@/lib/i18n';

/**
 * Whether the user accepted their invitation.
 */
export function UserStatusBadge({ active }: { active: boolean }) {
    return active ? <Badge value={__('Active')} className="badge-success" /> : <Badge value={__('Pending')} className="badge-warning" />;
}
