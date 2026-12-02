import { ArchiveBoxIcon, ArrowDownTrayIcon, ExclamationTriangleIcon, ServerStackIcon } from '@heroicons/react/24/outline';

import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { __ } from '@/lib/i18n';
import { download } from '@/routes/snapshots';

export interface SnapshotDownload {
    fileId: string;
    volumeName: string;
    volumeType: string;
    exists: boolean;
}

/**
 * The copy picker of a snapshot stored on several volumes. Downloads are
 * plain links: the file is not an Inertia page.
 */
export function SnapshotDownloadModal({
    snapshot,
    onClose,
}: {
    snapshot: { id: string; size: string | null; downloads: SnapshotDownload[] } | null;
    onClose: () => void;
}) {
    return (
        <Modal
            open={snapshot !== null}
            onClose={onClose}
            title={__('Download Snapshot')}
            className="backdrop-blur"
            actions={<Button label={__('Close')} onClick={onClose} />}
        >
            {snapshot && (
                <>
                    <p className="text-sm text-base-content/70">{__('This snapshot is stored on several volumes. Choose which copy to download.')}</p>

                    {snapshot.size && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-base-content/60">
                            <ArchiveBoxIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="font-mono">{snapshot.size}</span>
                        </div>
                    )}

                    <div className="mt-4 space-y-2">
                        {snapshot.downloads.map((file) => {
                            const name = (
                                <span className="flex min-w-0 items-center gap-2">
                                    <ServerStackIcon className="h-4 w-4 shrink-0 text-base-content/60" aria-hidden="true" />
                                    <span className="truncate font-medium">{file.volumeName}</span>
                                    <span className="text-xs text-base-content/50">({file.volumeType})</span>
                                </span>
                            );

                            return file.exists ? (
                                <a
                                    key={file.fileId}
                                    href={download.url(snapshot.id, { query: { file: file.fileId } })}
                                    target="_blank"
                                    rel="noopener"
                                    className="flex items-center justify-between gap-3 rounded-lg border border-base-300 px-4 py-3 transition-colors hover:border-primary hover:bg-base-200/40"
                                >
                                    {name}
                                    <ArrowDownTrayIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                </a>
                            ) : (
                                <div
                                    key={file.fileId}
                                    className="flex items-center justify-between gap-3 rounded-lg border border-base-300 px-4 py-3 opacity-60"
                                >
                                    {name}
                                    <span className="badge shrink-0 gap-1 badge-xs badge-warning">
                                        <ExclamationTriangleIcon className="h-3 w-3" aria-hidden="true" />
                                        {__('File missing')}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </Modal>
    );
}
