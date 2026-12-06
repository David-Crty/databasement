import { ChatBubbleBottomCenterTextIcon, PlusIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { update } from '@/actions/App/Http/Controllers/Web/Snapshot/SnapshotCommentController';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

interface SnapshotCommentProps {
    snapshotId: string;
    comment: string | null;
    canEdit: boolean;
    editing: boolean;
    onEdit: () => void;
    onDone: () => void;
}

/**
 * A snapshot's comment, edited in place by whoever may (the list stops
 * refreshing meanwhile); read-only users expand a long one instead.
 */
export function SnapshotComment({ snapshotId, comment, canEdit, editing, onEdit, onDone }: SnapshotCommentProps) {
    const [expanded, setExpanded] = useState(false);

    if (editing) {
        return <CommentEditor snapshotId={snapshotId} comment={comment} onDone={onDone} />;
    }

    if (comment) {
        return (
            <div className="mt-1 flex max-w-md min-w-0 items-start gap-1.5">
                <ChatBubbleBottomCenterTextIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-base-content/40" aria-hidden="true" />
                <button
                    type="button"
                    className={cn(
                        'min-w-0 link text-start text-sm text-base-content/70 link-hover hover:text-base-content',
                        (canEdit || !expanded) && 'line-clamp-2',
                    )}
                    aria-label={canEdit ? `${__('Edit comment')}: ${comment}` : undefined}
                    aria-expanded={canEdit ? undefined : expanded}
                    onClick={() => (canEdit ? onEdit() : setExpanded((shown) => !shown))}
                >
                    {comment}
                </button>
            </div>
        );
    }

    if (!canEdit) {
        return null;
    }

    return (
        <Button
            label={__('Add comment')}
            icon={PlusIcon}
            onClick={onEdit}
            className="-ms-2 mt-1 btn-ghost font-normal text-base-content/50 transition-opacity btn-xs hover:text-primary md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        />
    );
}

function CommentEditor({ snapshotId, comment, onDone }: { snapshotId: string; comment: string | null; onDone: () => void }) {
    const [draft, setDraft] = useState(comment ?? '');
    const [error, setError] = useState<string | undefined>(undefined);
    const [processing, setProcessing] = useState(false);
    const field = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const textarea = field.current?.querySelector('textarea');

        textarea?.focus();
        textarea?.setSelectionRange(textarea.value.length, textarea.value.length);
    }, []);

    const save = () => {
        router.visit(update(snapshotId), {
            data: { comment: draft },
            preserveScroll: true,
            preserveState: true,
            onStart: () => setProcessing(true),
            onSuccess: () => onDone(),
            onError: (errors) => setError(errors.comment),
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <div ref={field} className="mt-1 max-w-md">
            <Textarea
                rows={2}
                maxLength={1000}
                aria-label={__('Comment')}
                placeholder={__('e.g. Backup before upgrading to version 1.37')}
                hint={<span className="hidden sm:block">{__('Ctrl/⌘ + Enter to save, Esc to cancel')}</span>}
                textareaClassName="textarea-sm leading-6"
                value={draft}
                error={error}
                readOnly={processing}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        event.stopPropagation();
                        onDone();
                    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                        event.preventDefault();
                        save();
                    }
                }}
            />
            <div className="mt-1 flex items-center justify-end gap-1">
                <Button label={__('Cancel')} className="btn-ghost btn-xs" onClick={onDone} />
                <Button label={__('Save')} className="btn-primary btn-xs" loading={processing} onClick={save} />
            </div>
        </div>
    );
}
