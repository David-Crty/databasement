import { useRef, useState } from 'react';

import { show } from '@/actions/App/Http/Controllers/Web/Configuration/CronDescriptionController';
import { useDebouncedEffect } from '@/hooks/use-debounced';
import { useJsonAction } from '@/hooks/use-json-action';

/**
 * A cron expression in words while it is typed, worded by the server: null
 * while blank or invalid, undefined while the current value is not described
 * yet (or its lookup failed). `initial` is the description of the starting
 * value, sent with the page, so nothing is fetched until the value changes.
 */
export function useCronDescription(expression: string, initial: string | null = null): string | null | undefined {
    const [described, setDescribed] = useState({ expression, description: initial });
    const latest = useRef(expression);
    const describe = useJsonAction<{ expression: string }, { description: string | null }>(show());

    useDebouncedEffect(
        () => {
            latest.current = expression;

            if (expression.trim() !== '') {
                describe
                    .run(
                        { expression },
                        { onSuccess: (result) => latest.current === expression && setDescribed({ expression, description: result.description }) },
                    )
                    .catch(() => undefined);
            }
        },
        [expression],
        { skipMount: true },
    );

    if (expression.trim() === '') {
        return null;
    }

    return described.expression === expression ? described.description : undefined;
}
