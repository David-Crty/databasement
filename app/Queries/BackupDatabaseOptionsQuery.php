<?php

namespace App\Queries;

use App\Enums\DatabaseSelectionMode;
use App\Models\Backup;
use App\Models\DatabaseServer;
use App\Models\Snapshot;
use App\Services\Backup\Databases\DatabaseProvider;

/**
 * What a one-off backup of selected databases can pick from, per backup
 * configuration of a server.
 */
class BackupDatabaseOptionsQuery
{
    /** The databases the configuration names (path-based types, selected mode). */
    public const string SOURCE_CONFIGURED = 'configured';

    /** The databases on the server, within the configuration's pattern. */
    public const string SOURCE_SERVER = 'server';

    /** What an agent-backed configuration backed up before: the app cannot list them itself. */
    public const string SOURCE_HISTORY = 'history';

    public function __construct(private readonly DatabaseProvider $databases) {}

    /**
     * Per backup configuration, what can be picked, or why nothing can: the
     * listing failed (`unlisted`, with the reason in `detail`), nothing
     * matches (`empty`), or the agent never backed anything up (`no-history`).
     *
     * @return list<array{id: string, label: string, source: string, databases: list<string>, problem: string|null, detail: string|null}>
     */
    public function forServer(DatabaseServer $server): array
    {
        $serverDatabases = null;
        $configurations = [];

        foreach ($server->backups as $backup) {
            $source = $this->sourceFor($server, $backup);
            $problem = null;
            $detail = null;
            $databases = [];

            try {
                $databases = match ($source) {
                    self::SOURCE_CONFIGURED => $backup->database_names ?? [],
                    self::SOURCE_SERVER => $this->withinScope($backup, $serverDatabases ??= $this->databases->listDatabasesForServer($server)),
                    default => $this->withinScope($backup, $this->previouslyBackedUp($backup)),
                };
            } catch (\Throwable $e) {
                $problem = 'unlisted';
                $detail = $e->getMessage();
            }

            if ($problem === null && $databases === []) {
                $problem = $source === self::SOURCE_HISTORY ? 'no-history' : 'empty';
            }

            $configurations[] = [
                'id' => $backup->id,
                'label' => $backup->getDisplayLabel(),
                'source' => $source,
                'databases' => array_values(array_map('strval', $databases)),
                'problem' => $problem,
                'detail' => $detail,
            ];
        }

        return $configurations;
    }

    private function sourceFor(DatabaseServer $server, Backup $backup): string
    {
        return match (true) {
            $server->database_type->identifiesDatabasesByPath(),
            $backup->database_selection_mode === DatabaseSelectionMode::Selected => self::SOURCE_CONFIGURED,
            $server->agent_id === null => self::SOURCE_SERVER,
            default => self::SOURCE_HISTORY,
        };
    }

    /**
     * @param  array<string>  $databases
     * @return array<string>
     */
    private function withinScope(Backup $backup, array $databases): array
    {
        if ($backup->database_selection_mode === DatabaseSelectionMode::Pattern) {
            return DatabaseServer::filterDatabasesByPattern($databases, $backup->database_include_pattern ?? '');
        }

        return $databases;
    }

    /**
     * @return array<int, string>
     */
    private function previouslyBackedUp(Backup $backup): array
    {
        return Snapshot::query()
            ->where('backup_id', $backup->id)
            ->completed()
            ->distinct()
            ->orderBy('database_name')
            ->pluck('database_name')
            ->all();
    }
}
