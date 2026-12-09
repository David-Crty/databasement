import {
    ArchiveBoxIcon,
    ArrowPathRoundedSquareIcon,
    BookOpenIcon,
    CalendarDaysIcon,
    CalendarIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon,
    Square3Stack3DIcon,
} from '@heroicons/react/24/outline';

import { RadioCard, RadioCardGroup } from '@/components/radio-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { __, trans_choice } from '@/lib/i18n';

import type { BackupPartProps } from './backup-card-props';
import { SubgroupHeading } from './form-section';
import type { BackupEntry, RetentionPolicy } from './types';

const DAY_MARKS = [1, 7, 14, 30, 90, 365];

function toNumber(value: string): number | null {
    return value === '' ? null : Number(value);
}

/**
 * How long a card keeps its snapshots. Switching to a policy whose values
 * were cleared brings back the defaults of a new card.
 */
export function BackupRetention({ cardKey, entry, onChange, error, defaults }: Omit<BackupPartProps, 'type'> & { defaults: BackupEntry }) {
    const setPolicy = (value: string) => {
        const policy = value as RetentionPolicy;
        const patch: Partial<BackupEntry> = { retention_policy: policy };

        if (policy === 'days' && !entry.retention_days) {
            patch.retention_days = defaults.retention_days;
        }

        if (policy === 'gfs' && !entry.gfs_keep_daily && !entry.gfs_keep_weekly && !entry.gfs_keep_monthly) {
            patch.gfs_keep_daily = defaults.gfs_keep_daily;
            patch.gfs_keep_weekly = defaults.gfs_keep_weekly;
            patch.gfs_keep_monthly = defaults.gfs_keep_monthly;
        }

        onChange(patch);
    };

    const days = entry.retention_days ?? 14;
    const tiers = [
        { field: 'gfs_keep_daily', label: __('Daily'), hint: __('Keep last N daily snapshots'), max: 90, color: 'text-info', icon: CalendarDaysIcon },
        {
            field: 'gfs_keep_weekly',
            label: __('Weekly'),
            hint: __('Keep last N weekly snapshots'),
            max: 52,
            color: 'text-primary',
            icon: CalendarIcon,
        },
        {
            field: 'gfs_keep_monthly',
            label: __('Monthly'),
            hint: __('Keep last N monthly snapshots'),
            max: 24,
            color: 'text-success',
            icon: CalendarIcon,
        },
    ] as const;

    return (
        <div className="space-y-3 border-t border-base-200 pt-6">
            <SubgroupHeading icon={ArchiveBoxIcon}>{__('How long to keep')}</SubgroupHeading>

            <RadioCardGroup label={__('Retention Policy')} className="grid-cols-1 sm:grid-cols-3">
                <RadioCard
                    name={`retention-${cardKey}`}
                    value="days"
                    icon={CalendarDaysIcon}
                    label={__('Days')}
                    hint={__('Keep the last N days')}
                    checked={entry.retention_policy === 'days'}
                    onChange={setPolicy}
                />
                <RadioCard
                    name={`retention-${cardKey}`}
                    value="gfs"
                    icon={Square3Stack3DIcon}
                    label={__('GFS')}
                    hint={__('Tiered retention')}
                    checked={entry.retention_policy === 'gfs'}
                    onChange={setPolicy}
                />
                <RadioCard
                    name={`retention-${cardKey}`}
                    value="forever"
                    icon={ArrowPathRoundedSquareIcon}
                    label={__('Forever')}
                    hint={__('Keep everything')}
                    checked={entry.retention_policy === 'forever'}
                    onChange={setPolicy}
                />
            </RadioCardGroup>

            {entry.retention_policy === 'days' && (
                <div className="space-y-4 rounded-lg border border-base-300 bg-base-100 p-4">
                    <div className="flex items-center gap-3">
                        <div
                            className={cn(
                                'flex items-center overflow-hidden rounded-md border bg-base-100',
                                error('retention_days') ? 'border-error' : 'border-base-300',
                            )}
                        >
                            <input
                                type="number"
                                min="1"
                                max="365"
                                aria-label={__('Retention period')}
                                aria-invalid={error('retention_days') ? true : undefined}
                                className="w-20 bg-transparent px-3 py-2 text-center text-sm font-semibold text-base-content tabular-nums outline-none"
                                value={entry.retention_days ?? ''}
                                onChange={(event) => onChange({ retention_days: toNumber(event.target.value) })}
                            />
                            <span className="border-l border-base-300 bg-base-200/60 px-2.5 py-2 text-xs text-base-content/60 select-none">
                                {__('days')}
                            </span>
                        </div>
                        <span className="text-sm text-base-content/60">{__('Retention period')}</span>
                    </div>
                    {error('retention_days') && <p className="text-sm text-error">{error('retention_days')}</p>}

                    <div className="flex justify-between gap-2">
                        {DAY_MARKS.map((mark) => (
                            <button
                                key={mark}
                                type="button"
                                className={cn(
                                    'font-mono text-xs tabular-nums transition-colors',
                                    entry.retention_days === mark ? 'font-bold text-primary' : 'text-base-content/40 hover:text-base-content/70',
                                )}
                                onClick={() => onChange({ retention_days: mark })}
                            >
                                {mark}
                            </button>
                        ))}
                    </div>

                    <p className="border-t border-base-200 pt-3 text-xs leading-relaxed text-base-content/60">
                        {trans_choice(
                            '{1} Snapshots older than :count day will be deleted automatically during the next cleanup run.|[2,*] Snapshots older than :count days will be deleted automatically during the next cleanup run.',
                            days,
                        )}
                    </p>
                </div>
            )}

            {entry.retention_policy === 'gfs' && (
                <div className="space-y-4 rounded-lg border border-base-300 bg-base-100 p-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-info/10 text-info">
                                <InformationCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <p className="text-sm leading-relaxed text-base-content/75">
                                {__(
                                    'Grandfather-Father-Son keeps a tiered set of snapshots across multiple time horizons. Set any tier to 0 to disable it.',
                                )}
                            </p>
                        </div>
                        <Button
                            label={__('Docs')}
                            href="https://david-crty.github.io/databasement/user-guide/backups/#retention-policies"
                            newTab
                            className="shrink-0 btn-ghost btn-sm"
                            icon={BookOpenIcon}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {tiers.map((tier) => (
                            <label key={tier.field} className="flex flex-col gap-2 rounded-lg border border-base-300 bg-base-100 p-3">
                                <span className={cn('flex items-center gap-1.5 text-xs font-semibold', tier.color)}>
                                    <tier.icon className="h-3.5 w-3.5" aria-hidden="true" />
                                    {tier.label}
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    max={tier.max}
                                    placeholder="0"
                                    aria-invalid={error(tier.field) ? true : undefined}
                                    className="w-full rounded-md border border-base-300 bg-base-200/30 px-2.5 py-1.5 text-center text-sm font-semibold tabular-nums outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                                    value={entry[tier.field] ?? ''}
                                    onChange={(event) => onChange({ [tier.field]: toNumber(event.target.value) })}
                                />
                                <span className="text-center text-xs leading-tight text-base-content/50">{tier.hint}</span>
                            </label>
                        ))}
                    </div>
                    {tiers.map(
                        (tier) =>
                            error(tier.field) && (
                                <p key={tier.field} className="text-sm text-error">
                                    {error(tier.field)}
                                </p>
                            ),
                    )}

                    <p className="border-t border-base-200 pt-3 text-xs leading-relaxed text-base-content/50">
                        {__('Snapshots matching multiple tiers are counted only once toward storage quotas.')}
                    </p>
                </div>
            )}

            {entry.retention_policy === 'forever' && (
                <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3.5">
                    <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                    <div>
                        <p className="text-sm leading-snug font-semibold">{__('Snapshots will be kept indefinitely')}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-base-content/60">
                            {__(
                                'No automatic cleanup will run. Make sure you have sufficient storage capacity and a manual retention strategy in place.',
                            )}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
