import { CheckCircleIcon, ExclamationTriangleIcon, InformationCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/cn';
import type { Toast, ToastType } from '@/types';

const STYLE: Record<ToastType, { icon: typeof CheckCircleIcon; className: string; timeout: number }> = {
    success: { icon: CheckCircleIcon, className: 'alert-success', timeout: 6000 },
    info: { icon: InformationCircleIcon, className: 'alert-info', timeout: 6000 },
    warning: { icon: ExclamationTriangleIcon, className: 'alert-warning', timeout: 9000 },
    error: { icon: XCircleIcon, className: 'alert-error', timeout: 9000 },
};

type Listener = (toast: Toast) => void;

const listeners = new Set<Listener>();
let pending: Toast | null = null;

/**
 * Show a toast from anywhere in the app. Server feedback arrives as the
 * `toast` flash (see `listenForFlashToasts`). A toast sent before the toaster
 * mounts, as on the first page load, waits for it.
 */
export function showToast(toast: Toast): void {
    if (listeners.size === 0) {
        pending = toast;

        return;
    }

    listeners.forEach((listener) => listener(toast));
}

/**
 * One toast at a time, at the bottom, with a progress bar that pauses on hover,
 * like the toaster the app always had.
 */
export function Toaster() {
    const [toast, setToast] = useState<(Toast & { key: number }) | null>(null);
    const [progress, setProgress] = useState(100);
    const remaining = useRef(0);
    const startedAt = useRef(0);
    const timer = useRef<number | undefined>(undefined);

    const close = useCallback(() => {
        window.clearInterval(timer.current);
        setToast(null);
    }, []);

    const run = useCallback(() => {
        window.clearInterval(timer.current);
        startedAt.current = Date.now();
        const total = toast ? STYLE[toast.type].timeout : 0;
        const from = remaining.current;

        timer.current = window.setInterval(() => {
            const left = from - (Date.now() - startedAt.current);

            if (left <= 0) {
                close();

                return;
            }

            setProgress((left / total) * 100);
        }, 50);
    }, [toast, close]);

    useEffect(() => {
        const listener: Listener = (next) => {
            remaining.current = STYLE[next.type].timeout;
            setProgress(100);
            setToast({ ...next, key: Date.now() });
        };

        listeners.add(listener);

        if (pending) {
            listener(pending);
            pending = null;
        }

        return () => {
            listeners.delete(listener);
        };
    }, []);

    useEffect(() => {
        if (toast) {
            run();
        }

        return () => window.clearInterval(timer.current);
    }, [toast, run]);

    if (!toast) {
        return null;
    }

    const { icon: Icon, className } = STYLE[toast.type];

    return (
        <div
            key={toast.key}
            aria-live="polite"
            className="toast toast-bottom z-[999] cursor-pointer overflow-hidden rounded-box !whitespace-normal"
            onMouseEnter={() => {
                window.clearInterval(timer.current);
                remaining.current -= Date.now() - startedAt.current;
            }}
            onMouseLeave={run}
        >
            <button type="button" className={cn('alert w-full cursor-pointer gap-2 text-start', className)} onClick={close}>
                <Icon className="hidden h-7 w-7 shrink-0 sm:inline-block" aria-hidden="true" />
                <span className="grid">
                    <span className="font-bold">{toast.message}</span>
                    {toast.description && <span className="text-xs whitespace-pre-line">{toast.description}</span>}
                </span>
            </button>
            <progress className="progress -mt-3 h-1 w-full" max={100} value={progress} aria-hidden="true" />
        </div>
    );
}
