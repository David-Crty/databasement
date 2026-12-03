import { ChevronDownIcon, ChevronUpDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { __ } from '@/lib/i18n';
import type { Paginated, Sort } from '@/types';

import { Pagination } from './pagination';
import { EmptyState } from './empty-state';

export interface Column<T> {
    key: string;
    label: ReactNode;
    /** Sorts on `key` when clicked; the server allow-lists sortable columns. */
    sortable?: boolean;
    className?: string;
    /** Classes of the column's cells (`hidden sm:table-cell` with the same on `className`). */
    cellClassName?: string;
    render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    rows: Paginated<T> | T[];
    rowKey: (row: T) => string | number;
    sort?: Sort;
    onSort?: (column: string) => void;
    /** Rendered in the last, unlabelled column. */
    actions?: (row: T) => ReactNode;
    empty?: ReactNode;
    /** Props reloaded by the pagination links. */
    only?: string[];
    /** Extra classes of a row (state colours, `group` for hover reveals). */
    rowClassName?: (row: T) => string | false | undefined;
    /** A checkbox per row and one for the page: the ticked row keys. */
    selection?: { selected: string[]; onChange: (selected: string[]) => void };
    /** Extra classes of the `<table>` (`table-fixed`). */
    tableClassName?: string;
}

/**
 * The listing table of index pages: sortable headers, typed cells, empty state
 * and Laravel paginator links.
 */
export function DataTable<T>({
    columns,
    rows,
    rowKey,
    sort,
    onSort,
    actions,
    empty,
    only,
    rowClassName,
    selection,
    tableClassName,
}: DataTableProps<T>) {
    const data = Array.isArray(rows) ? rows : rows.data;
    const pageKeys = data.map((row) => String(rowKey(row)));
    const pageSelected = pageKeys.length > 0 && pageKeys.every((key) => selection?.selected.includes(key));
    const toggle = (keys: string[], checked: boolean) => {
        if (!selection) {
            return;
        }

        const rest = selection.selected.filter((key) => !keys.includes(key));
        selection.onChange(checked ? [...rest, ...keys] : rest);
    };

    return (
        <div>
            <div className="overflow-x-auto">
                <table className={cn('table', tableClassName)}>
                    <thead className="text-base-content">
                        <tr>
                            {selection && (
                                <th className="w-1">
                                    <input
                                        type="checkbox"
                                        className="checkbox checkbox-sm"
                                        aria-label={__('Select all')}
                                        checked={pageSelected}
                                        onChange={(event) => toggle(pageKeys, event.target.checked)}
                                    />
                                </th>
                            )}
                            {columns.map((column) => (
                                <th
                                    key={column.key}
                                    className={cn(column.sortable && onSort && 'cursor-pointer hover:bg-base-200', column.className)}
                                    aria-sort={sort?.column === column.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                                >
                                    {column.sortable && onSort ? (
                                        <button type="button" className="cursor-pointer" onClick={() => onSort(column.key)}>
                                            {column.label}
                                            <SortIcon active={sort?.column === column.key} direction={sort?.direction} />
                                        </button>
                                    ) : (
                                        column.label
                                    )}
                                </th>
                            ))}
                            {actions && <th className="w-1" />}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((row) => (
                            <tr key={rowKey(row)} className={cn('hover:bg-base-200', rowClassName?.(row))}>
                                {selection && (
                                    <td className="w-1">
                                        <input
                                            type="checkbox"
                                            className="checkbox checkbox-sm"
                                            aria-label={__('Select')}
                                            checked={selection.selected.includes(String(rowKey(row)))}
                                            onChange={(event) => toggle([String(rowKey(row))], event.target.checked)}
                                        />
                                    </td>
                                )}
                                {columns.map((column) => (
                                    <td key={column.key} className={column.cellClassName}>
                                        {column.render(row)}
                                    </td>
                                ))}
                                {actions && <td className="py-0 text-right">{actions(row)}</td>}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {data.length === 0 && empty && <EmptyState title={empty} />}
            </div>
            {!Array.isArray(rows) && <Pagination meta={rows.meta} only={only} />}
        </div>
    );
}

function SortIcon({ active, direction }: { active: boolean; direction?: 'asc' | 'desc' }) {
    const Icon = !active ? ChevronUpDownIcon : direction === 'asc' ? ChevronDownIcon : ChevronUpIcon;

    return <Icon className="ms-1 mb-1 inline size-3!" aria-hidden="true" />;
}
