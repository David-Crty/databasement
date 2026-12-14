import { router, usePage } from '@inertiajs/react';
import type { FlashData } from '@inertiajs/core';
import { useEffect, useState } from 'react';

type Flashed<K extends keyof FlashData> = NonNullable<FlashData[K]>;

/**
 * A value the server flashed to be shown once (a new token, an invitation
 * link): kept until the user dismisses it, even when a poll replaces the
 * page's flash, and never in the browser history.
 */
export function useFlashedValue<K extends keyof FlashData>(key: K): [Flashed<K> | null, () => void] {
    // The first page carries no `flash` key when nothing was flashed.
    const flash = usePage().flash as Partial<FlashData> | undefined;
    const [value, setValue] = useState<Flashed<K> | null>(flash?.[key] ?? null);

    useEffect(
        () =>
            router.on('flash', (event) => {
                const flashed = (event.detail.flash as Partial<FlashData>)[key];

                if (flashed !== undefined && flashed !== null) {
                    setValue(flashed);
                }
            }),
        [key],
    );

    return [value, () => setValue(null)];
}
