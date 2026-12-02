import { useEffect, useRef, useState } from 'react';

import { show } from '@/actions/App/Http/Controllers/Web/Configuration/CronDescriptionController';
import { useJsonAction } from '@/hooks/use-json-action';

const DEBOUNCE_MS = 300;

/**
 * A cron expression in words while it is typed, worded by the server (null
 * while blank or invalid). `initial` is the description of the starting
 * value, sent with the page, so nothing is fetched until the value changes.
 */
export function useCronDescription(expression: string, initial: string | null = null): string | null {
    const [description, setDescription] = useState<string | null>(initial);
    const describe = useJsonAction<{ expression: string }, { description: string | null }>(show());
    const first = useRef(true);

    useEffect(() => {
        if (first.current) {
            first.current = false;

            return;
        }

        if (expression.trim() === '') {
            return;
        }

        const timer = window.setTimeout(
            () => void describe.run({ expression }, { onSuccess: (result) => setDescription(result.description) }),
            DEBOUNCE_MS,
        );

        return () => window.clearTimeout(timer);
        // `describe` is a new object on every render; only the expression drives the call.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [expression]);

    return expression.trim() === '' ? null : description;
}
