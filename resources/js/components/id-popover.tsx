import { Popover } from '@/components/ui/popover';

/**
 * A record id shortened to its last seven characters; the full id on hover.
 */
export function IdPopover({ id }: { id: string }) {
    return (
        <Popover
            trigger={<kbd className="kbd font-mono kbd-xs">#{id.slice(-7)}</kbd>}
            label={id}
            triggerClassName="inline-flex align-middle"
            className="p-2 font-mono"
        >
            {id}
        </Popover>
    );
}
