import { TrashIcon } from '@heroicons/react/24/outline';

import { Button } from '@/components/ui/button';
import { __, trans_choice } from '@/lib/i18n';

interface SnapshotSelectionBarProps {
    /** How many rows are ticked. */
    selected: number;
    /** Whether every snapshot matching the filters is selected, on every page. */
    allMatching: boolean;
    /** How many snapshots match the filters. */
    total: number;
    /** Whether every row of the page is ticked while more pages match (offers "select all"). */
    canSelectAll: boolean;
    onSelectAll: () => void;
    onClear: () => void;
    onDelete: () => void;
    /** While the deletion's counts are fetched. */
    loading: boolean;
}

/**
 * The bar above the snapshots list while rows are selected: the count,
 * extending the selection to every matching snapshot, and the bulk delete.
 */
export function SnapshotSelectionBar({
    selected,
    allMatching,
    total,
    canSelectAll,
    onSelectAll,
    onClear,
    onDelete,
    loading,
}: SnapshotSelectionBarProps) {
    return (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-base-200 px-4 py-2 text-sm">
            {allMatching ? (
                <span>{trans_choice('All :count matching snapshot is selected.|All :count matching snapshots are selected.', total)}</span>
            ) : (
                <>
                    <span>{trans_choice(':count snapshot selected.|:count snapshots selected.', selected)}</span>
                    {canSelectAll && (
                        <Button
                            label={trans_choice('Select all :count matching snapshot|Select all :count matching snapshots', total)}
                            onClick={onSelectAll}
                            className="btn-link px-0 btn-xs"
                        />
                    )}
                </>
            )}
            <Button label={__('Clear selection')} onClick={onClear} className="btn-ghost btn-xs" />
            <Button label={__('Delete')} icon={TrashIcon} loading={loading} onClick={onDelete} className="ml-auto btn-error btn-xs" />
        </div>
    );
}
