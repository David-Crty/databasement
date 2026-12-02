import { useState } from 'react';

import { show } from '@/actions/App/Http/Controllers/Web/Configuration/CronDescriptionController';
import { useDebouncedEffect } from '@/hooks/use-debounced';
import { useJsonAction } from '@/hooks/use-json-action';

/**
 * A cron expression in words while it is typed, worded by the server (null
 * while blank or invalid). `initial` is the description of the starting
 * value, sent with the page, so nothing is fetched until the value changes.
 */
export function useCronDescription(expression: string, initial: string | null = null): string | null {
    const [description, setDescription] = useState<string | null>(initial);
    const describe = useJsonAction<{ expression: string }, { description: string | null }>(show());

    useDebouncedEffect(
        () => {
            if (expression.trim() !== '') {
                void describe.run({ expression }, { onSuccess: (result) => setDescription(result.description) });
            }
        },
        [expression],
        { skipMount: true },
    );

    return expression.trim() === '' ? null : description;
}
