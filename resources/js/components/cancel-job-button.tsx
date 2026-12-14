import { ExclamationTriangleIcon, StopCircleIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useState } from 'react';

import { store } from '@/actions/App/Http/Controllers/Web/BackupJob/BackupJobCancellationController';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { __ } from '@/lib/i18n';

interface CancelJobButtonProps {
    jobId: string;
    /** "Server / database" a restore writes to; null for a backup. */
    restoreTarget: string | null;
    /** A labelled button (the logs modal) rather than an icon. */
    label?: string;
    onCancelled?: () => void;
}

/**
 * Cancel a backup or restore in progress, after a confirmation saying what a
 * cancelled job leaves behind. Render it only for a job the user may cancel
 * (`job.can.cancel`); the page reloads with the outcome as a toast.
 */
export function CancelJobButton({ jobId, restoreTarget, label, onCancelled }: CancelJobButtonProps) {
    const [confirming, setConfirming] = useState(false);
    const [processing, setProcessing] = useState(false);

    const cancel = () => {
        router.visit(store(jobId), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: () => onCancelled?.(),
            onFinish: () => {
                setProcessing(false);
                setConfirming(false);
            },
        });
    };

    return (
        <>
            <Button
                icon={StopCircleIcon}
                label={label}
                tooltip={label ? undefined : __('Cancel')}
                aria-label={label ?? __('Cancel')}
                className="btn-ghost text-error btn-sm"
                onClick={() => setConfirming(true)}
            />
            <ConfirmModal
                open={confirming}
                title={__('Cancel Job')}
                message={__('The job stops at its next step, or within 30 seconds while a command runs.')}
                confirmLabel={__('Cancel job')}
                cancelLabel={__('Keep running')}
                processing={processing}
                onConfirm={cancel}
                onClose={() => setConfirming(false)}
            >
                {restoreTarget ? (
                    <Alert icon={ExclamationTriangleIcon} className="mt-4 alert-warning">
                        <div className="space-y-1">
                            <div className="font-semibold">{__('The target database may be left unusable: :target', { target: restoreTarget })}</div>
                            <div>
                                {__(
                                    'Once the restore has started loading data, the previous content of this database is already gone. Cancelling then leaves it partially restored, with only some of its tables and rows. Run a restore again to get a usable database.',
                                )}
                            </div>
                        </div>
                    </Alert>
                ) : (
                    <p className="mt-2 text-sm opacity-80">
                        {__('The source database is not affected: the dump only reads it, and its partial file is discarded.')}
                    </p>
                )}
            </ConfirmModal>
        </>
    );
}
