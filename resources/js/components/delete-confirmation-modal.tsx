import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { Alert } from '@/components/ui/alert';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { __, trans_choice } from '@/lib/i18n';

interface DeleteConfirmationModalProps {
    open: boolean;
    title: string;
    message: string;
    /** Snapshots deleted along with the record. */
    snapshotCount?: number;
    /** Offers to keep the backup files on the storage. */
    keepFiles?: { checked: boolean; onChange: (checked: boolean) => void };
    /** Why the record cannot be deleted: shown in place of the Delete button. */
    blockedReason?: string;
    processing?: boolean;
    onConfirm: () => void;
    onClose: () => void;
    children?: ReactNode;
}

export function DeleteConfirmationModal({
    open,
    title,
    message,
    snapshotCount = 0,
    keepFiles,
    blockedReason,
    processing,
    onConfirm,
    onClose,
    children,
}: DeleteConfirmationModalProps) {
    return (
        <ConfirmModal
            open={open}
            title={title}
            message={message}
            confirmLabel={__('Delete')}
            blockedReason={blockedReason}
            processing={processing}
            onConfirm={onConfirm}
            onClose={onClose}
        >
            {snapshotCount > 0 && (
                <Alert icon={ExclamationTriangleIcon} className="mt-4 alert-warning">
                    {trans_choice(':count snapshot will also be deleted.|:count snapshots will also be deleted.', snapshotCount)}
                </Alert>
            )}

            {children}

            {keepFiles && (
                <label className="mt-4 flex cursor-pointer items-start gap-3">
                    <input
                        type="checkbox"
                        className="checkbox mt-0.5 checkbox-sm"
                        checked={keepFiles.checked}
                        onChange={(event) => keepFiles.onChange(event.target.checked)}
                    />
                    <span className="text-sm">{__('Keep backup files on storage (only delete database records)')}</span>
                </label>
            )}
        </ConfirmModal>
    );
}
