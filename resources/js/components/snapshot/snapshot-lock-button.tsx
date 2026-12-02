import { LockOpenIcon } from '@heroicons/react/24/outline';
import { LockClosedIcon } from '@heroicons/react/24/solid';
import { router } from '@inertiajs/react';
import { useState } from 'react';

import { destroy, store } from '@/actions/App/Http/Controllers/Web/Snapshot/SnapshotLockController';
import { Button } from '@/components/ui/button';
import { __ } from '@/lib/i18n';

/**
 * Keep a snapshot out of automatic cleanup, or release it. A locked snapshot
 * shows its state to everyone; only who may lock can change it.
 */
export function SnapshotLockButton({ snapshotId, locked, canLock }: { snapshotId: string; locked: boolean; canLock: boolean }) {
    const [processing, setProcessing] = useState(false);
    const toggle = () =>
        router.visit(locked ? destroy(snapshotId) : store(snapshotId), {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
        });

    if (locked) {
        return (
            <Button
                label={__('Locked')}
                icon={LockClosedIcon}
                tooltip={canLock ? __('Kept out of automatic cleanup. Click to unlock.') : __('Kept out of automatic cleanup.')}
                aria-label={__('Locked')}
                disabled={!canLock}
                loading={processing}
                onClick={toggle}
                className="btn-ghost font-normal text-base-content/50 btn-xs hover:text-primary"
            />
        );
    }

    if (!canLock) {
        return null;
    }

    return (
        <Button
            label={__('Lock')}
            icon={LockOpenIcon}
            tooltip={__('Keep this snapshot out of automatic cleanup')}
            aria-label={__('Lock')}
            loading={processing}
            onClick={toggle}
            className="btn-ghost font-normal text-base-content/50 transition-opacity btn-xs hover:text-primary md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        />
    );
}
