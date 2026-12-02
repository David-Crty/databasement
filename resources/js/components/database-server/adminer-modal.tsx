import { useEffect, useState } from 'react';

import { store as openAdminerSession } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerAdminerSessionController';
import { DatabaseTypeIcon, type DatabaseTypeValue } from '@/components/database-type-icon';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { useJsonAction } from '@/hooks/use-json-action';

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
            className="backdrop-blur-sm"
            boxClassName="flex h-[95vh] w-[95vw] max-w-none flex-col overflow-hidden p-0"
        >
            {server && <AdminerFrame key={server.id} server={server} />}
        </Modal>
    );
}

function AdminerFrame({ server }: { server: AdminerTarget }) {
    const session = useJsonAction<Record<string, never>, { url: string }>();
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        session.run({}, { route: openAdminerSession(server.id), onSuccess: (result) => setUrl(result.url) }).catch(() => undefined);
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
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <Spinner />
                    </div>
                )}
            </div>
        </div>
    );
}
