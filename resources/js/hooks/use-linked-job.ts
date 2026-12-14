import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';

/**
 * The job whose logs are open, kept in the `?job=` parameter so the URL can
 * be shared: the server opens the same logs from it (`linkedJob` prop).
 */
export function useLinkedJob(linkedJobId: string | null) {
    const [jobId, setJobId] = useState(linkedJobId);
    const { url } = usePage();

    const open = (id: string | null) => {
        setJobId(id);

        const next = new URL(url, window.location.origin);

        if (id === null) {
            next.searchParams.delete('job');
        } else {
            next.searchParams.set('job', id);
        }

        router.replace({ url: next.pathname + next.search, preserveState: true, preserveScroll: true });
    };

    return [jobId, open] as const;
}
