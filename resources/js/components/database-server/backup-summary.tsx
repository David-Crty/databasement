import {
    ArchiveBoxArrowDownIcon,
    ArchiveBoxIcon,
    CircleStackIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    ServerStackIcon,
} from '@heroicons/react/24/outline';

import type { IconComponent } from '@/components/ui/icon';
import { __ } from '@/lib/i18n';

export interface PlanSummary {
    complete: boolean;
    what: string | null;
    where: string | null;
    path: string | null;
    when: string | null;
    keep: string;
}

function Term({ icon: Icon, label }: { icon: IconComponent; label: string }) {
    return (
        <dt className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-base-content/50 uppercase">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
        </dt>
    );
}

/**
 * The plan a card describes, or what is still missing.
 */
export function BackupSummary({ summary }: { summary: PlanSummary }) {
    if (!summary.complete) {
        return (
            <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
                    <ExclamationTriangleIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug font-semibold">{__('Configuration incomplete')}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-base-content/60">
                        {__('Fill in the fields above to see a summary of this backup plan.')}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3.5">
            <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <ArchiveBoxArrowDownIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold tracking-wider text-primary/70 uppercase">{__('Summary')}</span>
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {summary.what && (
                    <>
                        <Term icon={CircleStackIcon} label={__('What')} />
                        <dd className="font-semibold text-base-content">{summary.what}</dd>
                    </>
                )}
                <Term icon={ServerStackIcon} label={__('Where')} />
                <dd className="font-semibold text-base-content">
                    {summary.where}
                    {summary.path && <span className="font-mono text-xs font-normal text-base-content/50"> / {summary.path}</span>}
                </dd>
                <Term icon={ClockIcon} label={__('When')} />
                <dd className="font-semibold text-base-content">{summary.when}</dd>
                <Term icon={ArchiveBoxIcon} label={__('Keep')} />
                <dd className="font-semibold text-base-content">{summary.keep}</dd>
            </dl>
        </div>
    );
}
