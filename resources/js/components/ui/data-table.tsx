import { ChevronDownIcon, ChevronUpDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import type { Paginated, Sort } from '@/types';

import { Pagination } from './pagination';

export interface Column<T> {
    key: string;
    label: ReactNode;
    /** Sorts on `key` when clicked; the server allow-lists sortable columns. */
    sortable?: boolean;
    className?: string;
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
}

/**
 * The listing table of index pages: sortable headers, typed cells, empty state
 * and Laravel paginator links.
 */
export function DataTable<T>({ columns, rows, rowKey, sort, onSort, actions, empty, only }: DataTableProps<T>) {
    const data = Array.isArray(rows) ? rows : rows.data;

    return (
        <div>
            <div className="overflow-x-auto">
                <table className="table">
                    <thead className="text-base-content">
                        <tr>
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
                            <tr key={rowKey(row)} className="hover:bg-base-200">
                                {columns.map((column) => (
                                    <td key={column.key}>{column.render(row)}</td>
                                ))}
                                {actions && <td className="py-0 text-right">{actions(row)}</td>}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {data.length === 0 && empty && <div className="py-4 text-center text-base-content/50">{empty}</div>}
            </div>
            {!Array.isArray(rows) && <Pagination meta={rows.meta} only={only} />}
        </div>
    );
}

function SortIcon({ active, direction }: { active: boolean; direction?: 'asc' | 'desc' }) {
    const Icon = !active ? ChevronUpDownIcon : direction === 'asc' ? ChevronDownIcon : ChevronUpIcon;

    return <Icon className="ms-1 mb-1 inline size-3!" aria-hidden="true" />;
}
