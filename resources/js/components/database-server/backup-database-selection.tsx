import {
    CheckBadgeIcon,
    CircleStackIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon,
    MinusCircleIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import type { SVGProps } from 'react';

import regexSvg from '../../../svg/bootstrap/regex.svg?raw';
import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { Alert } from '@/components/ui/alert';
import { Choices } from '@/components/ui/choices';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { SvgIcon } from '@/components/ui/svg-icon';
import { Textarea } from '@/components/ui/textarea';
import { Toggle } from '@/components/ui/toggle';
import { filterByPattern, isValidPattern, parseNameList } from '@/lib/backup-summary';
import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';

import type { BackupPartProps } from './backup-card-props';
import { SubgroupHeading } from './form-section';
import type { SelectionMode } from './types';
import { Badge } from '@/components/ui/badge';

function RegexIcon({ className }: SVGProps<SVGSVGElement>) {
    return <SvgIcon svg={regexSvg} className={className} />;
}

const EXAMPLES = ['^prod_', '^(?!test_)', '^(?!.*preprod)'];

export interface DatabaseList {
    names: string[];
    loading: boolean;
}

interface BackupDatabaseSelectionProps extends BackupPartProps {
    databases: DatabaseList;
    hasAgent: boolean;
    onModeChange: (mode: SelectionMode) => void;
}

/**
 * What a card backs up on a server that lists its databases: all of them, a
 * selection, or those matching a pattern, and the tables to leave out.
 */
export function BackupDatabaseSelection({ cardKey, entry, type, onChange, error, databases, hasAgent, onModeChange }: BackupDatabaseSelectionProps) {
    const setMode = (value: string) => {
        onChange({ database_selection_mode: value as SelectionMode });
        onModeChange(value as SelectionMode);
    };

    const pattern = entry.database_include_pattern;
    const matched = filterByPattern(databases.names, pattern);
    const examples = [
        __('matches databases starting with prod_'),
        __('excludes databases starting with test_'),
        __('excludes databases containing preprod'),
    ];

    return (
        <div className="space-y-3">
            <SubgroupHeading icon={CircleStackIcon}>{__('What to back up')}</SubgroupHeading>

            <RadioCardGroup label={__('Database selection mode')} className="grid-cols-1 sm:grid-cols-3">
                <RadioCard
                    name={`selection-${cardKey}`}
                    value="all"
                    icon={CircleStackIcon}
                    label={__('All databases')}
                    hint={__('Back up every user database')}
                    checked={entry.database_selection_mode === 'all'}
                    onChange={setMode}
                />
                <RadioCard
                    name={`selection-${cardKey}`}
                    value="selected"
                    icon={CheckBadgeIcon}
                    label={__('Selected')}
                    hint={__('Pick specific databases')}
                    checked={entry.database_selection_mode === 'selected'}
                    onChange={setMode}
                />
                <RadioCard
                    name={`selection-${cardKey}`}
                    value="pattern"
                    icon={RegexIcon}
                    label={__('Pattern')}
                    hint={__('Filter by regex')}
                    checked={entry.database_selection_mode === 'pattern'}
                    onChange={setMode}
                />
            </RadioCardGroup>

            {entry.database_selection_mode === 'all' && (
                <div className="flex items-start gap-3 rounded-lg border border-base-300 bg-base-100 p-4">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-info/10 text-info">
                        <InformationCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                        <p className="text-sm leading-relaxed text-base-content/80">
                            {__('All user databases will be backed up. System databases are automatically excluded.')}
                        </p>
                        {databases.names.length > 0 && (
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-base-content/60">{__('Detected databases:')}</span>
                                <Badge value={databases.names.length} className="badge-ghost font-mono tabular-nums" />
                            </div>
                        )}
                    </div>
                </div>
            )}

            {entry.database_selection_mode === 'selected' && (
                <div className="rounded-lg border border-base-300 bg-base-100 p-4">
                    {databases.loading ? (
                        <div className="flex items-center gap-2 text-base-content/70">
                            <Spinner className="h-4 w-4" />
                            {__('Loading databases...')}
                        </div>
                    ) : databases.names.length > 0 ? (
                        <Choices
                            label={__('Select Databases')}
                            hint={__('Select one or more databases to backup')}
                            options={databases.names.map((name) => ({ value: name, label: name }))}
                            value={entry.database_names}
                            error={error('database_names')}
                            onChange={(names) => onChange({ database_names: names, database_names_input: names.join(', ') })}
                        />
                    ) : (
                        <Input
                            label={__('Database Names')}
                            placeholder={__('e.g., db1, db2, db3')}
                            hint={__('Enter database names separated by commas')}
                            required
                            value={entry.database_names_input}
                            error={error('database_names')}
                            onChange={(event) =>
                                onChange({ database_names_input: event.target.value, database_names: parseNameList(event.target.value) })
                            }
                        />
                    )}
                </div>
            )}

            {entry.database_selection_mode === 'pattern' && (
                <div className="space-y-4 rounded-lg border border-base-300 bg-base-100 p-4">
                    <div>
                        <span className="mb-1.5 flex items-center justify-between">
                            <span className="text-xs font-medium text-base-content/70">{__('Include Pattern')}</span>
                            <span className="font-mono text-[10px] text-base-content/40">{__('regex · case-insensitive')}</span>
                        </span>
                        <span className="flex items-center">
                            <span className="rounded-l-lg border border-r-0 border-base-300 bg-base-200 px-3 py-2 font-mono text-sm text-base-content/50 select-none">
                                /
                            </span>
                            <input
                                type="text"
                                className="input flex-1 rounded-none font-mono text-sm"
                                aria-label={__('Include Pattern')}
                                placeholder={__('e.g., ^prod_ or ^(?!test_)')}
                                aria-invalid={error('database_include_pattern') ? true : undefined}
                                value={pattern}
                                onChange={(event) => onChange({ database_include_pattern: event.target.value })}
                            />
                            <span className="rounded-r-lg border border-l-0 border-base-300 bg-base-200 px-3 py-2 font-mono text-sm text-base-content/50 select-none">
                                /i
                            </span>
                        </span>
                    </div>

                    <div className="space-y-1.5">
                        <span className="text-xs font-medium text-base-content/60">{__('Examples:')}</span>
                        <div className="space-y-1 text-xs text-base-content/60">
                            {EXAMPLES.map((example, index) => (
                                <div key={example} className="flex items-baseline gap-2">
                                    <code className="shrink-0 rounded border border-base-300 bg-base-100 px-1.5 py-0.5 font-mono">{example}</code>
                                    <span>{examples[index]}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {error('database_include_pattern') && (
                        <Alert icon={XCircleIcon} className="alert-error">
                            {error('database_include_pattern')}
                        </Alert>
                    )}

                    {databases.names.length === 0 ? (
                        <Alert
                            icon={hasAgent ? InformationCircleIcon : ExclamationTriangleIcon}
                            className={hasAgent ? 'alert-info' : 'alert-warning'}
                        >
                            {hasAgent
                                ? __('Pattern preview is not available for agent-managed servers.')
                                : __('Test connection to see pattern preview.')}
                        </Alert>
                    ) : pattern !== '' && !isValidPattern(pattern) ? (
                        <Alert icon={ExclamationTriangleIcon} className="alert-warning">
                            {__('Invalid regular expression pattern.')}
                        </Alert>
                    ) : (
                        <div className="overflow-hidden rounded-lg border border-base-300 bg-base-200/40">
                            <div className="flex items-center justify-between border-b border-base-300 bg-base-200/60 px-3 py-2">
                                <span className="text-xs font-semibold text-base-content/70">{__('Preview')}</span>
                                <span className="text-xs text-base-content/60 tabular-nums">
                                    {pattern !== '' ? (
                                        <>
                                            <span className="font-semibold text-success">{matched.length}</span>
                                            <span className="text-base-content/50">
                                                /{databases.names.length} {__('matched')}
                                            </span>
                                        </>
                                    ) : (
                                        `${databases.names.length} ${__('databases')}`
                                    )}
                                </span>
                            </div>
                            <ul className="max-h-48 divide-y divide-base-200 overflow-y-auto">
                                {databases.names.map((name) => {
                                    const isMatch = pattern !== '' && matched.includes(name);

                                    return (
                                        <li
                                            key={name}
                                            className={cn(
                                                'flex items-center gap-2.5 px-3 py-2 text-sm transition-opacity',
                                                pattern !== '' && !isMatch && 'opacity-35',
                                            )}
                                        >
                                            {isMatch ? (
                                                <CheckCircleIcon className="h-4 w-4 shrink-0 text-success" aria-label={__('matched')} />
                                            ) : pattern !== '' ? (
                                                <MinusCircleIcon className="h-4 w-4 shrink-0 text-base-content/40" aria-hidden="true" />
                                            ) : (
                                                <span className="h-4 w-4 shrink-0 rounded-full border border-base-300" />
                                            )}
                                            <span className={cn('font-mono text-xs', isMatch ? 'font-medium' : 'text-base-content/70')}>{name}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            {type.supportsExcludedTables && (
                <>
                    <Toggle
                        className="toggle-primary"
                        label={__('Exclude tables')}
                        hint={__('Leave specific tables out of every database in this backup')}
                        checked={entry.exclude_tables}
                        onChange={(checked) => onChange({ exclude_tables: checked })}
                    />
                    {entry.exclude_tables && (
                        <Textarea
                            label={__('Excluded Tables')}
                            placeholder={__('e.g., web_api_log, web_service_log')}
                            hint={__('Table names without schema prefix, separated by commas or new lines.')}
                            rows={3}
                            value={entry.excluded_tables}
                            error={error('excluded_tables')}
                            onChange={(event) => onChange({ excluded_tables: event.target.value })}
                        />
                    )}
                </>
            )}
        </div>
    );
}
