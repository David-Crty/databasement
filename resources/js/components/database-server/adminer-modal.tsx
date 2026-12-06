import { XCircleIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';

import { store as openAdminerSession } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerAdminerSessionController';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useJsonAction } from '@/hooks/use-json-action';
import { __ } from '@/lib/i18n';

export interface AdminerTarget {
    id: string;
    name: string;
    type: DatabaseTypeValue;
    typeLabel: string;
}

/**
 * Adminer on a server, framed full screen. Opening it points the Adminer
 * route at the server (DatabaseServerAdminerSessionController), then frames
 * that route, which is not an Inertia page.
 */
export function AdminerModal({ server, onClose }: { server: AdminerTarget | null; onClose: () => void }) {
    return (
        <Modal
            open={server !== null}
            onClose={onClose}
            label={server ? __('Adminer: :name', { name: server.name }) : undefined}
            boxClassName="flex h-[95vh] w-[95vw] max-w-none flex-col overflow-hidden p-0"
        >
            {server && <AdminerFrame key={server.id} server={server} />}
        </Modal>
    );
}

function AdminerFrame({ server }: { server: AdminerTarget }) {
    const session = useJsonAction<Record<string, never>, { url: string }>();
    const [url, setUrl] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    const open = () => {
        session.run({}, { route: openAdminerSession(server.id), onSuccess: (result) => setUrl(result.url) }).catch(() => setFailed(true));
    };

    const retry = () => {
        setFailed(false);
        open();
    };

    useEffect(() => {
        open();
        // Opened once per server.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="flex h-[95vh] flex-col">
            <div className="flex shrink-0 items-center gap-2 border-b border-base-300 px-4 py-2 pe-12">
                <DatabaseTypeIcon type={server.type} className="h-5 w-5" />
                <span className="text-sm text-base-content/70">{server.typeLabel}</span>
                <h3 className="text-sm font-bold">{server.name}</h3>
            </div>
            <div className="min-h-0 flex-1">
                {url ? (
                    <iframe src={url} title={server.name} className="h-full w-full border-0" allow="fullscreen" />
                ) : failed ? (
                    <div className="p-4">
                        <Alert
                            icon={XCircleIcon}
                            className="alert-error"
                            title={__('Adminer could not be opened.')}
                            actions={<Button label={__('Retry')} className="btn-sm" onClick={retry} />}
                        />
                    </div>
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <Spinner />
                    </div>
                )}
            </div>
        </div>
    );
}
