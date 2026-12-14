import { useHttp } from '@inertiajs/react';
import type { FormDataType, UrlMethodPair } from '@inertiajs/core';

interface RunOptions<TResult> {
    onSuccess?: (result: TResult) => void;
    onError?: (errors: Record<string, string>) => void;
    /** The endpoint of this call, when it depends on a row (`show(user.id)`). */
    route?: UrlMethodPair;
}

/**
 * The one way to call a JSON endpoint (a session route returning JSON, not a
 * page): test a connection, load a list, generate a key. The payload is given
 * per call; a 422 fills `errors` and calls `onError` instead of throwing.
 * A call can target another route of the same endpoint (`route`), for one
 * whose URL holds the record it reads.
 */
export function useJsonAction<TPayload extends FormDataType<TPayload>, TResult>(route?: UrlMethodPair) {
    const http = useHttp<TPayload, TResult>({} as TPayload);

    return {
        run: (payload: TPayload, options: RunOptions<TResult> = {}) => {
            const target = options.route ?? route;

            if (!target) {
                throw new Error('useJsonAction needs a route, given to the hook or to run().');
            }

            http.transform(() => payload);

            return http.submit(target, {
                onSuccess: (result) => options.onSuccess?.(result),
                onError: (errors) => options.onError?.(errors as Record<string, string>),
            });
        },
        processing: http.processing,
        errors: http.errors as Partial<Record<string, string>>,
    };
}
