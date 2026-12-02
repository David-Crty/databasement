import { ArrowDownTrayIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { __ } from '@/lib/i18n';
import { index as snapshots } from '@/routes/snapshots';

/**
 * What restoring onto a Redis/Valkey server takes: there is no automated
 * restore, so the steps to restore an RDB snapshot by hand.
 */
export function RedisRestoreModal({ serverId, onClose }: { serverId: string | null; onClose: () => void }) {
    return (
        <Modal
            open={serverId !== null}
            onClose={onClose}
            title={__('Restore Redis / Valkey Snapshot')}
            className="backdrop-blur"
            actions={<Button label={__('Close')} onClick={onClose} />}
        >
            <div className="space-y-4">
                <Alert icon={InformationCircleIcon} className="alert-info">
                    <span className="font-bold">{__('Manual Restore Required')}</span>
                    <p className="mt-1 text-sm">
                        {__('Automated restore is not supported for Redis/Valkey. RDB snapshots must be restored manually.')}
                    </p>
                </Alert>

                <div className="space-y-3 rounded-lg border border-base-300 bg-base-200 p-4">
                    <div className="text-sm font-semibold">{__('How to Restore an RDB Snapshot')}</div>
                    <ol className="list-inside list-decimal space-y-2 text-sm opacity-80">
                        <li>{__('Download the snapshot archive (.rdb.gz) from your storage volume.')}</li>
                        <li>{__('Extract the RDB file from the archive (e.g., gunzip snapshot.rdb.gz).')}</li>
                        <li>{__('Stop the Redis/Valkey server.')}</li>
                        <li>{__('Copy the RDB file to the Redis data directory, replacing dump.rdb.')}</li>
                        <li>{__('Set correct file permissions (e.g., chown redis:redis dump.rdb).')}</li>
                        <li>{__('Restart the Redis/Valkey server.')}</li>
                    </ol>
                </div>

                {serverId && (
                    <Button
                        label={__('View Backup Snapshots')}
                        icon={ArrowDownTrayIcon}
                        href={snapshots.url({ query: { serverFilter: serverId } })}
                        className="gap-2 btn-outline btn-sm"
                    />
                )}
            </div>
        </Modal>
    );
}
