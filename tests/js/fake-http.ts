import { http } from '@inertiajs/react';
import type { HttpRequestConfig } from '@inertiajs/core';
import { act } from '@testing-library/react';
import { vi } from 'vitest';

const inFlight = new Set<Promise<unknown>>();

/**
 * Answer the JSON requests `useHttp` sends (`useJsonAction`) without a
 * server. Returns the spy, so a test asserts what was sent.
 */
export function fakeHttp(answer: (config: HttpRequestConfig) => { status?: number; body: unknown }) {
    const request = vi.fn((config: HttpRequestConfig) => {
        const { status = 200, body } = answer(config);
        const response = Promise.resolve({ status, data: JSON.stringify(body), headers: {} });

        inFlight.add(response);
        void response.finally(() => inFlight.delete(response));

        return response;
    });

    http.setClient({ request });

    return request;
}

/**
 * The JSON body a fake request was sent with.
 */
export function sentJson(config: HttpRequestConfig | undefined): unknown {
    return typeof config?.data === 'string' ? JSON.parse(config.data) : config?.data;
}

/**
 * Let the components handle every fake answer already sent, inside `act`: for
 * a request a page sends on its own (on mount, on a timer) that the test does
 * not otherwise wait for.
 */
export async function settleHttp(): Promise<void> {
    await act(async () => {
        while (inFlight.size > 0) {
            await Promise.all([...inFlight]);
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
    });
}
