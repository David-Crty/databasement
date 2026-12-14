import { router, usePage } from '@inertiajs/react';
import type { VisitOptions } from '@inertiajs/core';

/**
 * Reloads some props of the current page for a new query string, keeping the
 * page state and scroll and replacing the history entry: a filter, a sort or
 * a search that changes part of the page.
 */
export function usePartialQuery(only: string[]) {
    const { url } = usePage();

    return (query: Record<string, string>, options: Pick<VisitOptions, 'onFinish'> = {}) =>
        router.get(new URL(url, window.location.origin).pathname, query, {
            only,
            preserveState: true,
            preserveScroll: true,
            replace: true,
            ...options,
        });
}
