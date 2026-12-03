import { ArchiveBoxIcon, CircleStackIcon, ClockIcon, DocumentIcon, NoSymbolIcon, PlusIcon, ServerStackIcon } from '@heroicons/react/24/outline';

import type { BackupConfiguration } from '@/components/database-server/backup-configuration';
import { Button } from '@/components/ui/button';
import type { IconComponent } from '@/components/ui/icon';
import { VOLUME_TYPE_ICONS } from '@/components/volume-type-icon';
import { __ } from '@/lib/i18n';
import { edit } from '@/routes/database-servers';

import type { ServerDetails } from './types';

/**
 * The backup configurations of a server's page, each summed up in words.
 */
export function BackupConfigurations({ server, canUpdate }: { server: ServerDetails; canUpdate: boolean }) {
    return (
        <div className="card overflow-hidden bg-base-100 shadow-sm card-border">
            <div className="flex items-center justify-between border-b border-base-200 px-4 py-3">
                <div className="flex items-center gap-2.5">
                    <ServerStackIcon className="h-4 w-4 opacity-60" aria-hidden="true" />
                    <h2 className="text-sm font-semibold">{__('Backup Configurations')}</h2>
                    <span className="badge badge-ghost badge-sm">{server.backups.length}</span>
                </div>
                {!server.backupsEnabled && <span className="badge badge-sm badge-warning">{__('Disabled')}</span>}
            </div>

            <div className="p-4">
                {server.backups.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-10 text-center">
                        <div className="avatar avatar-placeholder">
                            <div className="h-12 w-12 rounded-full bg-base-200">
                                <ServerStackIcon className="h-6 w-6 opacity-50" aria-hidden="true" />
                            </div>
                        </div>
                        <div>
                            <p className="text-sm font-medium">{__('No backup configurations')}</p>
                            <p className="mt-1 text-xs opacity-60">{__('Add a backup configuration to start protecting this server.')}</p>
                        </div>
                        {canUpdate && (
                            <Button
                                label={__('Add a backup configuration')}
                                icon={PlusIcon}
                                href={edit.url(server.id)}
                                className="btn-primary btn-sm"
                            />
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {server.backups.map((backup) => (
                            <BackupConfigurationSummary key={backup.id} backup={backup} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function BackupConfigurationSummary({ backup }: { backup: BackupConfiguration }) {
    const VolumeIcon = backup.volumeType ? VOLUME_TYPE_ICONS[backup.volumeType] : null;
    const NameIcon = backup.namesArePaths ? DocumentIcon : CircleStackIcon;

    return (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3.5">
            <dl className="grid gap-x-4 gap-y-2 text-sm" style={{ gridTemplateColumns: 'auto 1fr' }}>
                {(backup.what || backup.names.length > 0) && (
                    <>
                        <SummaryTerm icon={CircleStackIcon} label={__('What')} />
                        <dd className="font-semibold text-base-content">
                            {backup.names.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {backup.names.map((name) => (
                                        <span key={name} className="badge badge-ghost font-mono badge-sm normal-case">
                                            <NameIcon className="mr-1 h-3 w-3 opacity-60" aria-hidden="true" />
                                            {name}
                                        </span>
                                    ))}
                                </div>
                            ) : backup.pattern ? (
                                <span className="inline-flex items-center gap-1.5">
                                    {__('Databases matching')}
                                    <code className="rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs">/{backup.pattern}/i</code>
                                </span>
                            ) : (
                                backup.what
                            )}
                        </dd>
                    </>
                )}

                {backup.excludedTables.length > 0 && (
                    <>
                        <SummaryTerm icon={NoSymbolIcon} label={__('Excluded')} />
                        <dd className="flex flex-wrap items-center gap-1.5">
                            {backup.excludedTables.map((table) => (
                                <code key={table} className="rounded bg-base-200 px-1.5 py-0.5 font-mono text-xs break-all">
                                    {table}
                                </code>
                            ))}
                        </dd>
                    </>
                )}

                {backup.where && (
                    <>
                        <SummaryTerm icon={ServerStackIcon} label={__('Where')} />
                        <dd className="inline-flex items-center gap-1.5 font-semibold text-base-content">
                            {VolumeIcon && <VolumeIcon className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
                            <span>
                                {backup.where}
                                {backup.path && <span className="font-mono text-xs font-normal text-base-content/50"> / {backup.path}</span>}
                            </span>
                        </dd>
                    </>
                )}

                <SummaryTerm icon={ClockIcon} label={__('When')} />
                <dd className="font-semibold text-base-content">{backup.when}</dd>

                <SummaryTerm icon={ArchiveBoxIcon} label={__('Keep')} />
                <dd className="font-semibold text-base-content">{backup.keep}</dd>
            </dl>
        </div>
    );
}

function SummaryTerm({ icon: Icon, label }: { icon: IconComponent; label: string }) {
    return (
        <dt className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-base-content/50 uppercase">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
        </dt>
    );
}
