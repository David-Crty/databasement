import { http } from '@inertiajs/react';
import type { HttpRequestConfig } from '@inertiajs/core';
import { act } from '@testing-library/react';
import { vi } from 'vitest';

const inFlight = new Set<Promise<unknown>>();

/**
 * Answer the JSON requests `useHttp` sends (`useJsonAction`) without a
 * server. Returns the spy, so a test asserts what was sent. An answer given
 * as a promise holds the request until the test resolves it.
 */
type FakeAnswer = { status?: number; body: unknown };

export function fakeHttp(answer: (config: HttpRequestConfig) => FakeAnswer | Promise<FakeAnswer>) {
    const request = vi.fn((config: HttpRequestConfig) => {
        const response = Promise.resolve(answer(config)).then(({ status = 200, body }) => ({ status, data: JSON.stringify(body), headers: {} }));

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

export interface SentRequest {
    method: string;
    url: string;
    json: unknown;
}

type FakeHttp = ReturnType<typeof fakeHttp>;

/**
 * The requests a fake answered, in order, with their JSON body parsed.
 */
export function sentRequests(request: FakeHttp): SentRequest[] {
    return request.mock.calls.map(([config]) => ({ method: config.method.toLowerCase(), url: String(config.url), json: sentJson(config) }));
}

export function firstRequest(request: FakeHttp): SentRequest {
    return found(sentRequests(request).at(0), 'No request was sent.');
}

export function lastRequest(request: FakeHttp): SentRequest {
    return found(sentRequests(request).at(-1), 'No request was sent.');
}

/**
 * The first request whose URL contains `path`, among the ones a page sends
 * side by side.
 */
export function requestTo(request: FakeHttp, path: string): SentRequest {
    return found(
        sentRequests(request).find(({ url }) => url.includes(path)),
        `No request was sent to ${path}.`,
    );
}

function found(sent: SentRequest | undefined, message: string): SentRequest {
    if (sent === undefined) {
        throw new Error(message);
    }

    return sent;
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
