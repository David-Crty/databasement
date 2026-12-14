import { useEffect, useRef, type DependencyList, type EffectCallback } from 'react';

const DEBOUNCE_MS = 300;

/**
 * Runs `effect` once `deps` have stopped changing for `ms`. The effect of the
 * latest render runs, so it reads current values; what it returns runs when
 * the deps change again or the component unmounts (to ignore a late answer).
 * With `skipMount`, the values the component mounts with trigger nothing.
 */
export function useDebouncedEffect(
    effect: EffectCallback,
    deps: DependencyList,
    { ms = DEBOUNCE_MS, skipMount = false }: { ms?: number; skipMount?: boolean } = {},
): void {
    const latest = useRef(effect);
    const mounted = useRef(false);

    useEffect(() => {
        latest.current = effect;
    });

    useEffect(() => {
        if (skipMount && !mounted.current) {
            mounted.current = true;

            return;
        }

        let cleanup: ReturnType<EffectCallback>;
        const timer = window.setTimeout(() => (cleanup = latest.current()), ms);

        return () => {
            window.clearTimeout(timer);

            if (typeof cleanup === 'function') {
                cleanup();
            }
        };
        // The caller's deps decide when the effect runs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
}
