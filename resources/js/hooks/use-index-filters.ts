import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { showToast } from '@/components/ui/toaster';
import { __ } from '@/lib/i18n';
import type { IndexFilters, Sort } from '@/types';

const DEBOUNCE_MS = 300;

/**
 * The one way an index page filters, sorts and pages: the state lives in the
 * URL (validated by the page's List…Request), and every change is a partial
 * visit that reloads `only` and keeps the page state and scroll. Changing a
 * filter or the sort goes back to the first page.
 */
export function useIndexFilters<V extends Record<string, string>>(filters: IndexFilters<V>, only: string[]) {
    const { url } = usePage();
    const [values, setValues] = useState<V>(filters.values);
    const pending = useRef<number | undefined>(undefined);
    const first = useRef(true);

    const visit = (nextValues: V, sort: Sort) => {
        const path = new URL(url, window.location.origin).pathname;
        const query: Record<string, string> = Object.fromEntries(Object.entries(nextValues).filter(([, value]) => value !== ''));

        query.sort = sort.column;
        query.direction = sort.direction;

        router.get(path, query, { preserveState: true, preserveScroll: true, replace: true, only: [...only, 'filters'] });
    };

    useEffect(() => {
        if (first.current) {
            first.current = false;

            return;
        }

        window.clearTimeout(pending.current);
        pending.current = window.setTimeout(() => visit(values, filters.sort), DEBOUNCE_MS);

        return () => window.clearTimeout(pending.current);
        // A new sort or page arrives as props; only typed values debounce here.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values]);

    const hasFilters = Object.values(values).some((value) => value !== '');

    return {
        values,
        hasFilters,
        sort: filters.sort,
        set: <K extends keyof V>(key: K, value: V[K]) => setValues((current) => ({ ...current, [key]: value })),
        toggleSort: (column: string) =>
            visit(values, {
                column,
                direction: filters.sort.column === column && filters.sort.direction === 'asc' ? 'desc' : 'asc',
            }),
        clear: () => {
            const cleared = Object.fromEntries(Object.keys(values).map((key) => [key, ''])) as V;

            setValues(cleared);
            showToast({ type: 'success', message: __('Filters cleared.'), description: null });
        },
    };
}
