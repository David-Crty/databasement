import { CheckIcon } from '@heroicons/react/24/solid';
import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';

import { Button } from '@/components/ui/button';
import { useCopy } from '@/hooks/use-copy';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

/**
 * An icon-only copy button for a value already shown next to it (an ID),
 * named by `label` and confirming in place like `CopyInput`.
 */
export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
    const [copied, copyText] = useCopy();
    const name = copied ? __('Copied') : label;

    return (
        <Button
            icon={copied ? CheckIcon : ClipboardDocumentIcon}
            tooltip={name}
            aria-label={name}
            className={cn('btn-ghost btn-xs', copied && 'text-success', className)}
            onClick={() => copyText(text)}
        />
    );
}
