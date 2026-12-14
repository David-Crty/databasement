<?php

namespace App\Http\Resources\Web\DatabaseServer;

use App\Enums\DatabaseSelectionMode;
use App\Http\Resources\Web\WebResource;
use App\Models\Backup;
use App\Support\BackupConfiguration;
use App\Support\Formatters;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * A backup configuration as the server pages sum it up: the compact chip of
 * the list (`chip`) and the what / where / when / keep of the server page.
 * The `databaseServer` relation must be set (it is the server shown).
 *
 * @mixin Backup
 */
class BackupConfigurationResource extends WebResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var array{schedule: string, volume: string, databases: string, retention: string} $parts */
        $parts = $this->getDisplayLabel(false);
        $serverType = $this->databaseServer->database_type;
        $entry = $this->resource->toArray();
        $byPath = $serverType->identifiesDatabasesByPath();
        $names = is_array($this->database_names) ? array_values(array_filter($this->database_names, fn (mixed $name): bool => $name !== null && $name !== '')) : [];
        $listsNames = $names !== [] && ($byPath || $this->database_selection_mode === DatabaseSelectionMode::Selected);
        $firstVolume = $this->volumes->first();

        return [
            'id' => $this->id,
            'label' => $this->getDisplayLabel(),
            'chip' => [
                'schedule' => Str::limit($parts['schedule'], 30),
                'volume' => Str::limit($parts['volume'], 30),
                'databases' => $parts['databases'] !== '' ? Str::limit($parts['databases'], 20) : null,
                'retention' => $parts['retention'] !== '' ? Str::limit($parts['retention'], 15) : null,
            ],
            'volumeType' => $firstVolume?->type,
            'what' => BackupConfiguration::selectionSummary($entry, $serverType),
            'names' => $listsNames ? $names : [],
            'namesArePaths' => $byPath,
            'pattern' => ! $listsNames && $this->database_selection_mode === DatabaseSelectionMode::Pattern && ! empty($this->database_include_pattern)
                ? $this->database_include_pattern
                : null,
            'excludedTables' => array_values($this->excluded_tables ?? []),
            'where' => $this->volumes->pluck('name')->implode(', ') ?: null,
            'path' => $this->path ?: null,
            'when' => Formatters::cronTranslation($this->backupSchedule->expression).' ('.$this->backupSchedule->name.')',
            'keep' => BackupConfiguration::retentionSummary($entry),
        ];
    }
}
