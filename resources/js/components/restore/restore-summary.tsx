import { __ } from '@/lib/i18n';

interface RestoreSummaryProps {
    source: string;
    /** A date for a restore, "latest at run time" for a scheduled one. */
    snapshot: string;
    target: string;
    size?: string | null;
    schedule?: string | null;
}

/**
 * What a restore (or scheduled restore) will do, under its last step.
 */
export function RestoreSummary({ source, snapshot, target, size, schedule }: RestoreSummaryProps) {
    return (
        <div className="rounded-lg border border-base-300 bg-base-200 p-4">
            <div className="mb-2 text-sm font-semibold">{__('Restore Summary')}</div>
            <div className="space-y-1 text-sm opacity-70">
                <div>
                    <strong>{__('Source:')}</strong> {source}
                </div>
                <div>
                    <strong>{__('Snapshot:')}</strong> {snapshot}
                </div>
                <div>
                    <strong>{__('Target:')}</strong> {target}
                </div>
                {size && (
                    <div>
                        <strong>{__('Size:')}</strong> {size}
                    </div>
                )}
                {schedule && (
                    <div>
                        <strong>{__('Schedule:')}</strong> {schedule}
                    </div>
                )}
            </div>
        </div>
    );
}
