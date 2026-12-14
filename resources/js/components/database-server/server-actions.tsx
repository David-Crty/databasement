import { router } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

import { store as backup } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerBackupController';
import { update as switchBackups } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerBackupStatusController';
import { destroy } from '@/actions/App/Http/Controllers/Web/DatabaseServer/DatabaseServerController';
import { AdminerModal } from '@/components/database-server/adminer-modal';
import { BackupDatabasesModal } from '@/components/database-server/backup-databases-modal';
import { RedisRestoreModal } from '@/components/database-server/redis-restore-modal';
import type { DatabaseTypeValue } from '@/components/database-type-icon';
import { DeleteConfirmationModal } from '@/components/delete-confirmation-modal';
import { RestoreWizard, type RestoreWizardRequest } from '@/components/restore/restore-wizard';
import { __ } from '@/lib/i18n';

/** What the actions on a server need to know about it. */
export interface ServerTarget {
    id: string;
    name: string;
    type: DatabaseTypeValue;
    typeLabel: string;
    /** Snapshots deleted along with the server. */
    deleteSnapshotCount: number;
}

/**
 * The actions the servers list and a server's page share, with the dialogs
 * they open: backup now (all configurations, one, or picked databases),
 * restore (the wizard, or the manual steps for Redis), Adminer, the backup
 * switch and deletion. Render `dialogs` once in the page.
 */
export function useServerActions() {
    const [backingUp, setBackingUp] = useState<string | null>(null);
    const [pickingDatabases, setPickingDatabases] = useState<ServerTarget | null>(null);
    const [restoring, setRestoring] = useState<RestoreWizardRequest | null>(null);
    const [redisRestore, setRedisRestore] = useState<string | null>(null);
    const [browsing, setBrowsing] = useState<ServerTarget | null>(null);
    const [deleting, setDeleting] = useState<ServerTarget | null>(null);
    const [keepFiles, setKeepFiles] = useState(false);
    const [processing, setProcessing] = useState(false);

    const runBackup = (server: ServerTarget, backupId?: string) =>
        router.visit(backup(server.id), {
            data: backupId ? { backup_id: backupId } : {},
            preserveScroll: true,
            onStart: () => setBackingUp(backupId ?? server.id),
            onFinish: () => setBackingUp(null),
        });

    const confirmDelete = () => {
        if (!deleting) {
            return;
        }

        router.visit(destroy(deleting.id), {
            data: { keep_files: keepFiles },
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });
    };

    const dialogs: ReactNode = (
        <>
            <DeleteConfirmationModal
                open={deleting !== null}
                title={__('Delete Database Server')}
                message={__('Are you sure you want to delete this database server? This action cannot be undone.')}
                snapshotCount={deleting?.deleteSnapshotCount ?? 0}
                keepFiles={deleting && deleting.deleteSnapshotCount > 0 ? { checked: keepFiles, onChange: setKeepFiles } : undefined}
                processing={processing}
                onConfirm={confirmDelete}
                onClose={() => setDeleting(null)}
            />
            <RestoreWizard request={restoring} onClose={() => setRestoring(null)} />
            <RedisRestoreModal serverId={redisRestore} onClose={() => setRedisRestore(null)} />
            <BackupDatabasesModal server={pickingDatabases} onClose={() => setPickingDatabases(null)} />
            <AdminerModal server={browsing} onClose={() => setBrowsing(null)} />
        </>
    );

    return {
        dialogs,
        /** The server or backup configuration being backed up now. */
        backingUp,
        backup: runBackup,
        backupDatabases: setPickingDatabases,
        restore: (server: ServerTarget) =>
            server.type === 'redis' ? setRedisRestore(server.id) : setRestoring({ mode: 'server', targetServerId: server.id }),
        browse: setBrowsing,
        switchBackups: (server: ServerTarget, enabled: boolean) =>
            router.visit(switchBackups(server.id), { data: { enabled }, preserveScroll: true }),
        delete: (server: ServerTarget) => {
            setKeepFiles(false);
            setDeleting(server);
        },
    };
}
