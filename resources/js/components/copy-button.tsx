import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import copy from 'copy-to-clipboard';

import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toaster';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/**
 * Copies `text` and confirms with a toast. Uses copy-to-clipboard rather than
 * the Clipboard API, which needs a secure context and many installs are on
 * plain HTTP.
 */
export function CopyButton({ text, label = __('Copy'), className }: { text: string; label?: string; className?: string }) {
    return (
        <Button
            icon={ClipboardDocumentIcon}
            label={label}
            className={cn('btn-ghost btn-xs', className)}
            onClick={() => {
                copy(text);
                showToast({ type: 'success', message: __('Copied to clipboard!'), description: null });
            }}
        />
    );
}
