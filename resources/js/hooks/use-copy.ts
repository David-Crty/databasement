import copy from 'copy-to-clipboard';
import { useEffect, useState } from 'react';

import { showToast } from '@/components/ui/toaster';
import { __ } from '@/lib/i18n';

const CONFIRM_MS = 2000;

/**
 * Copies a value and reports `copied` for two seconds, for the copy control
 * to confirm in place; a copy the browser refused is an error toast. Uses copy-to-clipboard rather than the Clipboard API,
 * which needs a secure context and many installs are on plain HTTP.
 */
export function useCopy(): [boolean, (text: string) => void] {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) {
            return;
        }

        const timer = window.setTimeout(() => setCopied(false), CONFIRM_MS);

        return () => window.clearTimeout(timer);
    }, [copied]);

    return [
        copied,
        (text) => {
            void copy(text).then((copiedText) => {
                if (copiedText) {
                    setCopied(true);
                } else {
                    showToast({ type: 'error', message: __('Could not copy to the clipboard.'), description: null });
                }
            });
        },
    ];
}
