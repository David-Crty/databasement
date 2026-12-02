import { ChartPieIcon, CheckCircleIcon, ChevronRightIcon, ClockIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';

import hddSvg from '../../../svg/bootstrap/hdd.svg?raw';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { SvgIcon } from '@/components/ui/svg-icon';
import { cn } from '@/lib/cn';
import { __, trans_choice } from '@/lib/i18n';
import { index as snapshotsIndex } from '@/routes/snapshots';

/** DashboardCards::snapshots() */
export interface SnapshotStats {
    total: number;
    totalLabel: string;
    verified: number;
    missing: number;
}

/** DashboardCards::storage() */
export interface StorageStats {
    total: string;
}

/** DashboardCards::successRate() */
export interface SuccessRateStats {
    rate: number;
    tone: 'success' | 'warning' | 'error';
    running: number;
}

/**
 * The completed snapshots, and whether their files were found on the volumes.
 */
export function SnapshotsCard({ stats: { total, totalLabel, verified, missing } }: { stats: SnapshotStats }) {
    return (
        <Card>
            <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-base-content/50 uppercase">{__('Snapshots')}</h3>

                <div className="flex items-end justify-between">
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-bold tabular-nums">{totalLabel}</span>
                        <span className="text-sm text-base-content/40">{__('Snapshots')}</span>
                    </div>

                    {missing > 0 ? (
                        <Link
                            href={snapshotsIndex.url({ query: { flagFilter: 'missing' } })}
                            className="badge gap-1 py-2.5 badge-sm transition-all badge-warning hover:brightness-95"
                        >
                            <ExclamationTriangleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            {missing} {__('missing')}
                            <ChevronRightIcon className="h-3 w-3 opacity-60" aria-hidden="true" />
                        </Link>
                    ) : verified > 0 && verified === total ? (
                        <span className="badge gap-1 py-2.5 badge-sm badge-success">
                            <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            {__('All verified')}
                        </span>
                    ) : (
                        total > 0 && (
                            <span className="badge gap-1 badge-ghost py-2.5 badge-sm">
                                <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                {verified}/{total}
                            </span>
                        )
                    )}
                </div>
            </div>
        </Card>
    );
}

export function StorageCard({ stats }: { stats: StorageStats }) {
    return (
        <Card>
            <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary/10">
                    <SvgIcon svg={hddSvg} className="h-6 w-6 text-secondary" />
                </div>
                <div>
                    <div className="text-sm text-base-content/70">{__('Total Storage')}</div>
                    <div className="text-2xl font-bold">{stats.total}</div>
                </div>
            </div>
        </Card>
    );
}

const TONES: Record<SuccessRateStats['tone'], { bg: string; text: string }> = {
    success: { bg: 'bg-success/10', text: 'text-success' },
    warning: { bg: 'bg-warning/10', text: 'text-warning' },
    error: { bg: 'bg-error/10', text: 'text-error' },
};

/**
 * The share of the last 30 days' finished jobs that completed, and the jobs
 * running now.
 */
export function SuccessRateCard({ stats: { rate, tone, running } }: { stats: SuccessRateStats }) {
    return (
        <Card>
            <div className="flex items-center gap-4">
                <div className={cn('flex h-12 w-12 items-center justify-center rounded-lg', TONES[tone].bg)}>
                    <ChartPieIcon className={cn('h-6 w-6', TONES[tone].text)} aria-hidden="true" />
                </div>
                <div>
                    <div className="text-sm text-base-content/70">{__('Success Rate (30d)')}</div>
                    <div className="flex items-center gap-2 text-2xl font-bold">
                        {rate}%
                        {running > 0 && (
                            <span className="flex items-center gap-1 text-sm font-normal text-warning">
                                <Spinner className="loading-xs" />
                                {trans_choice('{1} :count running|[2,*] :count running', running, { count: running })}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
}
