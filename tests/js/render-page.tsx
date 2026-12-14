import { App, router } from '@inertiajs/react';
import type { Page, VisitOptions } from '@inertiajs/core';
import { render, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ComponentType } from 'react';
import { vi, type MockInstance } from 'vitest';

import type { SharedProps } from '@/types';

interface PageOptions<P> {
    props: P;
    shared: Partial<SharedProps>;
    url?: string;
    /** Flash data of the visit that rendered the page (a one-time token...). */
    flash?: Page['flash'];
}

const defaultShared: SharedProps = {
    app: { name: 'Databasement', locale: 'en', demoMode: false, repositoryUrl: 'https://github.com/David-Crty/databasement', twoFactorEnabled: true },
    auth: { user: null, can: { viewUsers: false } },
};

/**
 * Render a page component the way Inertia does (its layout included), from
 * the props of a fixture exported by the PHP edge test. Router visits and
 * client-side URL changes are spied on, so a test asserts what an
 * interaction sends.
 */
export function renderPage<P extends object>(
    Component: ComponentType<P>,
    { props, shared, url = '/', flash = {} }: PageOptions<P>,
): RenderResult & { user: UserEvent; visit: MockInstance<typeof router.visit>; replace: MockInstance<typeof router.replace> } {
    const visit = vi.spyOn(router, 'visit').mockImplementation(() => undefined);
    vi.spyOn(router, 'reload').mockImplementation(() => undefined);
    const replace = vi.spyOn(router, 'replace').mockImplementation(() => undefined);

    const page = {
        component: 'test',
        props: { ...defaultShared, ...shared, ...props, errors: {} },
        url,
        version: null,
        rescuedProps: [],
        flash,
    } as unknown as Page;

    const user = userEvent.setup();
    const result = render(
        <App initialPage={page} initialComponent={Component as ComponentType<unknown> as never} resolveComponent={() => Component as never} />,
    );

    return { ...result, user, visit, replace };
}

/**
 * The callbacks the page passed with its last visit, to play the server's
 * answer (`onFinish`, `onError`...).
 */
export function lastVisitOptions(visit: MockInstance<typeof router.visit>): VisitOptions {
    return visit.mock.calls.at(-1)?.[1] ?? {};
}

/**
 * The last Inertia visit a page made (a form submit, a delete...).
 */
export function lastVisit(visit: MockInstance<typeof router.visit>): { url: string; method: string | undefined; data: Record<string, unknown> } {
    const [href, options] = visit.mock.calls.at(-1) ?? [];
    const pair = href && typeof href === 'object' && 'method' in href ? href : undefined;
    const url = typeof href === 'string' ? href : href instanceof URL ? href.toString() : (pair?.url ?? '');

    return {
        url,
        method: options?.method ?? pair?.method,
        data: (options?.data ?? {}) as Record<string, unknown>,
    };
}
