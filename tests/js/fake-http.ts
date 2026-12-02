import { http } from '@inertiajs/react';
import type { HttpRequestConfig } from '@inertiajs/core';
import { vi } from 'vitest';

/**
 * Answer the JSON requests `useHttp` sends (`useJsonAction`) without a
 * server. Returns the spy, so a test asserts what was sent.
 */
export function fakeHttp(answer: (config: HttpRequestConfig) => { status?: number; body: unknown }) {
    const request = vi.fn(async (config: HttpRequestConfig) => {
        const { status = 200, body } = answer(config);

        return { status, data: JSON.stringify(body), headers: {} };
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
