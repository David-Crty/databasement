import { useEffect, useRef, useState } from 'react';

import { showToast } from '@/components/ui/toaster';
import { useDebouncedEffect } from '@/hooks/use-debounced';
import { usePartialQuery } from '@/hooks/use-partial-query';
import { __ } from '@/lib/i18n';
import type { IndexFilters, Sort } from '@/types';

/**
 * The one way an index page filters, sorts and pages: the state lives in the
 * URL (validated by the page's List…Request), and every change is a partial
 * visit that reloads `only` and keeps the page state and scroll. Changing a
 * filter or the sort goes back to the first page.
 */
export function useIndexFilters<V extends Record<string, string>>(filters: IndexFilters<V>, only: string[]) {
    const [values, setValues] = useState<V>(filters.values);

    const reload = usePartialQuery([...only, 'filters']);
    /** The sort last asked for, so a search sent before its answer keeps it. */
    const requestedSort = useRef(filters.sort);

    useEffect(() => {
        requestedSort.current = filters.sort;
    }, [filters.sort]);

    const visit = (nextValues: V, sort: Sort) => {
        const query: Record<string, string> = Object.fromEntries(Object.entries(nextValues).filter(([, value]) => value !== ''));

        query.sort = sort.column;
        query.direction = sort.direction;

        reload(query);
    };

    // A new sort or page arrives as props; only typed values debounce here.
    useDebouncedEffect(() => visit(values, requestedSort.current), [values], { skipMount: true });

    const hasFilters = Object.values(values).some((value) => value !== '');

    return {
        values,
        hasFilters,
        sort: filters.sort,
        set: <K extends keyof V>(key: K, value: V[K]) => setValues((current) => ({ ...current, [key]: value })),
        toggleSort: (column: string) => {
            requestedSort.current = {
                column,
                direction: requestedSort.current.column === column && requestedSort.current.direction === 'asc' ? 'desc' : 'asc',
            };
            visit(values, requestedSort.current);
        },
        clear: () => {
            const cleared = Object.fromEntries(Object.keys(values).map((key) => [key, ''])) as V;

            setValues(cleared);
            showToast({ type: 'success', message: __('Filters cleared.'), description: null });
        },
    };
}
