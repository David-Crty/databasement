import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { __ } from '@/lib/i18n';

import { Alert } from './alert';
import { Button } from './button';
import { Modal } from './modal';

interface ConfirmModalProps {
    open: boolean;
    title: ReactNode;
    message?: ReactNode;
    confirmLabel: string;
    confirmClassName?: string;
    cancelLabel?: string;
    /** The request is in flight: the confirm button spins. */
    processing?: boolean;
    /** Explains why the action cannot be done; hides the confirm button. */
    blockedReason?: string;
    onConfirm: () => void;
    onClose: () => void;
    children?: ReactNode;
}

/**
 * The one confirmation dialog: every destructive or irreversible action asks
 * through it.
 */
export function ConfirmModal({
    open,
    title,
    message,
    confirmLabel,
    confirmClassName = 'btn-error',
    cancelLabel,
    processing = false,
    blockedReason,
    onConfirm,
    onClose,
    children,
}: ConfirmModalProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            className="backdrop-blur"
            actions={
                <>
                    <Button label={cancelLabel ?? __('Cancel')} onClick={onClose} />
                    {!blockedReason && <Button label={confirmLabel} className={confirmClassName} loading={processing} onClick={onConfirm} />}
                </>
            }
        >
            {blockedReason ? (
                <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                    {blockedReason}
                </Alert>
            ) : (
                <>
                    {message && <p>{message}</p>}
                    {children}
                </>
            )}
        </Modal>
    );
}
