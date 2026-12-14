import { XMarkIcon } from '@heroicons/react/24/outline';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import { Header } from './header';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: ReactNode;
    /** The dialog's accessible name when it has no title (its body shows its own heading). */
    label?: string;
    subtitle?: ReactNode;
    separator?: boolean;
    actions?: ReactNode;
    /** Ignore Escape and backdrop clicks, and hide the close button. */
    persistent?: boolean;
    boxClassName?: string;
    children?: ReactNode;
}

/**
 * The native `<dialog>`, opened modally so focus is trapped and the rest of the
 * page is inert, styled with daisyUI's `modal` classes over a blurred page.
 */
export function Modal({ open, onClose, title, label, subtitle, separator = false, actions, persistent = false, boxClassName, children }: ModalProps) {
    const titleId = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const lastBox = useRef<ReactNode>(null);
    const [wasOpen, setWasOpen] = useState(open);
    const [closing, setClosing] = useState(false);

    if (wasOpen !== open) {
        setWasOpen(open);
        setClosing(!open && 'getAnimations' in Element.prototype);
    }

    const box = open ? (
        <div className={cn('modal-box', boxClassName)}>
            {!persistent && (
                <button
                    type="button"
                    className="btn absolute end-2 top-2 z-[999] btn-circle btn-ghost btn-sm"
                    aria-label={__('Close')}
                    tabIndex={-1}
                    onClick={onClose}
                >
                    <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                </button>
            )}

            {title && <Header as="h2" title={title} titleId={titleId} subtitle={subtitle} size="text-xl" separator={separator} className="!mb-5" />}

            <div>{children}</div>

            {separator && actions && <hr className="mt-5 border-t-[length:var(--border)] border-base-content/10" />}
            {actions && <div className="modal-action">{actions}</div>}
        </div>
    ) : null;

    useLayoutEffect(() => {
        if (open) {
            lastBox.current = box;
        }
    });

    useEffect(() => {
        const element = dialog.current;

        if (!element) {
            return;
        }

        if (open && !element.open) {
            element.showModal();
        } else if (!open && element.open) {
            element.close();

            let cancelled = false;

            void Promise.allSettled(element.getAnimations?.({ subtree: true }).map((animation) => animation.finished) ?? []).then(() => {
                if (!cancelled) {
                    setClosing(false);
                }
            });

            return () => {
                cancelled = true;
            };
        }
    }, [open]);

    return (
        <dialog
            ref={dialog}
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : label}
            className="modal backdrop-blur"
            onCancel={(event) => {
                event.preventDefault();

                if (!persistent) {
                    onClose();
                }
            }}
        >
            {/* eslint-disable-next-line react-hooks/refs */}
            {box ?? (closing ? lastBox.current : null)}
            {!persistent && (
                <div className="modal-backdrop">
                    <button type="button" tabIndex={-1} onClick={onClose}>
                        close
                    </button>
                </div>
            )}
        </dialog>
    );
}
