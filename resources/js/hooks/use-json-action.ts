import { useHttp } from '@inertiajs/react';
import type { FormDataType, UrlMethodPair } from '@inertiajs/core';

/**
 * The one way to call a JSON endpoint (a session route returning JSON, not a
 * page): test a connection, load a list, generate a key. The payload is given
 * per call; a 422 fills `errors` and calls `onError` instead of throwing.
 */
export function useJsonAction<TPayload extends FormDataType<TPayload>, TResult>(route: UrlMethodPair) {
    const http = useHttp<TPayload, TResult>({} as TPayload);

    return {
        run: (payload: TPayload, options: { onSuccess?: (result: TResult) => void; onError?: (errors: Record<string, string>) => void } = {}) => {
            http.transform(() => payload);

            return http.submit(route, {
                onSuccess: (result) => options.onSuccess?.(result),
                onError: (errors) => options.onError?.(errors as Record<string, string>),
            });
        },
        processing: http.processing,
        errors: http.errors as Partial<Record<string, string>>,
    };
}
