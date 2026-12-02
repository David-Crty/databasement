import { CopyInput } from '@/components/copy-input';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { __ } from '@/lib/i18n';

interface InvitationLinkModalProps {
    /** The link to show; the modal is open while it is set. */
    url: string | null;
    title: string;
    message: string;
    doneLabel?: string;
    onClose: () => void;
}

/**
 * A user's invitation link, to copy and send them.
 */
export function InvitationLinkModal({ url, title, message, doneLabel, onClose }: InvitationLinkModalProps) {
    return (
        <Modal
            open={url !== null}
            onClose={onClose}
            title={title}
            separator
            persistent
            className="backdrop-blur"
            actions={<Button label={doneLabel ?? __('Done')} className="btn-primary" onClick={onClose} />}
        >
            <p className="mb-4">{message}</p>
            <CopyInput value={url ?? ''} label={__('Invitation Link')} monospace={false} copiedToast={__('Link copied to clipboard!')} />
        </Modal>
    );
}
